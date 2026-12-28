package com.smartlocker.config;

import com.smartlocker.model.*;
import com.smartlocker.model.enums.*;
import com.smartlocker.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * Seeds demo accounts, 100 lockers (INR daily rates), bookings, payments,
 * maintenance records, and notifications on first startup.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = false)
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private static final String[] LOCATIONS = {
            "Main Library",
            "Engineering Block A",
            "Student Hostel North",
            "Central Admin Hub",
            "Innovation Center",
            "Mall Atrium West"
    };

    private static final LockerSize[] SIZE_CYCLE = {
            LockerSize.SMALL, LockerSize.MEDIUM, LockerSize.LARGE, LockerSize.EXTRA_LARGE
    };

    private static final String[] SAMPLE_NAMES = {
            "Aarav Sharma", "Maya Lin", "Liam Carter", "Sofia Rodriguez", "Noah Patel",
            "Chloe Bennett", "Ethan Brooks", "Zara Khan", "Lucas Meyer", "Ananya Verma",
            "Daniel Kim", "Olivia Foster", "Mateo Silva", "Hannah Nguyen", "Ryan Cooper",
            "Priya Nair", "Sebastian Cole", "Nadia Hassan", "Owen Gallagher", "Isabella Rossi"
    };

    private static final PaymentMethod[] PAYMENT_METHODS = PaymentMethod.values();

    private final UserRepository userRepository;
    private final LockerRepository lockerRepository;
    private final LockerRentalRepository rentalRepository;
    private final PaymentRecordRepository paymentRepository;
    private final MaintenanceRecordRepository maintenanceRepository;
    private final AppNotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            LockerRepository lockerRepository,
            LockerRentalRepository rentalRepository,
            PaymentRecordRepository paymentRepository,
            MaintenanceRecordRepository maintenanceRepository,
            AppNotificationRepository notificationRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.lockerRepository = lockerRepository;
        this.rentalRepository = rentalRepository;
        this.paymentRepository = paymentRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (lockerRepository.count() > 0 || userRepository.count() > 0) {
            return;
        }

        LocalDate today = LocalDate.now();
        String adminHash = passwordEncoder.encode("Admin@123");
        String userHash = passwordEncoder.encode("User@123");

        User admin = new User(
                "ADM-001", "Elena Vance", "admin@smartlocker.io", adminHash,
                "+1 (555) 204-8800", UserRole.ADMIN, UserStatus.ACTIVE, today.minusDays(180)
        );
        userRepository.save(admin);

        List<User> users = new ArrayList<>();
        for (int i = 0; i < SAMPLE_NAMES.length; i++) {
            String name = SAMPLE_NAMES[i];
            String num = String.format("%03d", i + 1);
            String slug = name.toLowerCase().replace(" ", ".");
            String email = (i == 0) ? "aarav.sharma@campus.edu" : slug + "@campus.edu";
            UserStatus status = (i == 17 || i == 19) ? UserStatus.INACTIVE : UserStatus.ACTIVE;
            User u = new User(
                    "USR-" + num,
                    name,
                    email,
                    userHash,
                    String.format("+1 (555) %03d-%04d", 310 + i, 1040 + i * 17),
                    UserRole.USER,
                    status,
                    today.minusDays(150L - i * 6L)
            );
            users.add(u);
        }
        userRepository.saveAll(users);

        List<Locker> lockers = new ArrayList<>();
        for (int i = 0; i < 100; i++) {
            int idx = i + 1;
            String padded = String.format("%03d", idx);
            LockerSize size = SIZE_CYCLE[i % SIZE_CYCLE.length];
            String location = LOCATIONS[i % LOCATIONS.length];
            LockerStatus status = idx <= 60 ? LockerStatus.AVAILABLE
                    : idx <= 90 ? LockerStatus.OCCUPIED
                    : LockerStatus.MAINTENANCE;
            lockers.add(new Locker(
                    "LOC-" + padded,
                    "L" + padded,
                    location,
                    size,
                    size.getDefaultDailyRateInr(),
                    status,
                    location + " — " + size.getDisplayName() + " smart compartment."
            ));
        }
        lockerRepository.saveAll(lockers);

        int rentalSeq = 1001;
        int paymentSeq = 5001;
        List<LockerRental> rentals = new ArrayList<>();
        List<PaymentRecord> payments = new ArrayList<>();

        // 30 Active rentals (L061..L090; last 3 overdue)
        for (int i = 0; i < 30; i++) {
            Locker locker = lockers.get(60 + i);
            User user = users.get(i % 18);
            boolean overdue = i >= 27;
            LocalDate start = today.plusDays(overdue ? -18 : -(2 + (i % 12)));
            LocalDate end = today.plusDays(overdue ? -(2 + (i % 3)) : (i == 0 ? 4 : 3 + (i % 14)));
            LocalDate bookingDate = start.minusDays(1);
            BigDecimal amount = calculateAmount(locker.getPrice(), start, end);
            String rentalId = "BK-" + (rentalSeq++);
            rentals.add(new LockerRental(rentalId, user.getUserId(), locker.getLockerId(),
                    bookingDate, start, end, amount, BookingStatus.ACTIVE, PaymentStatus.PAID, null, null));
            payments.add(new PaymentRecord("PAY-" + (paymentSeq++), rentalId, user.getUserId(),
                    amount, bookingDate, PAYMENT_METHODS[i % PAYMENT_METHODS.length], PaymentStatus.PAID));
        }

        // 10 Pending requests (L002..L011)
        for (int i = 0; i < 10; i++) {
            Locker locker = lockers.get(1 + i);
            User user = users.get(i % 10);
            LocalDate start = today.plusDays(1 + (i % 4));
            LocalDate end = start.plusDays(4 + (i % 6));
            LocalDate bookingDate = today.minusDays(i % 2);
            BigDecimal amount = calculateAmount(locker.getPrice(), start, end);
            String rentalId = "BK-" + (rentalSeq++);
            rentals.add(new LockerRental(rentalId, user.getUserId(), locker.getLockerId(),
                    bookingDate, start, end, amount, BookingStatus.PENDING, PaymentStatus.PENDING, null, null));
            payments.add(new PaymentRecord("PAY-" + (paymentSeq++), rentalId, user.getUserId(),
                    amount, bookingDate, PAYMENT_METHODS[(i + 1) % PAYMENT_METHODS.length], PaymentStatus.PENDING));
        }

        // 18 Completed historical rentals across past 6 months
        int[] offsets = {-165, -152, -135, -124, -108, -96, -82, -70, -58, -45, -36, -28, -22, -16, -14, -10, -7, -4};
        for (int i = 0; i < offsets.length; i++) {
            Locker locker = lockers.get(12 + (i % 35));
            User user = i < 3 ? users.get(0) : users.get(i % 18);
            LocalDate start = today.plusDays(offsets[i]);
            LocalDate end = start.plusDays(4 + (i % 7));
            LocalDate bookingDate = start.minusDays(1);
            BigDecimal amount = calculateAmount(locker.getPrice(), start, end);
            String rentalId = "BK-" + (rentalSeq++);
            rentals.add(new LockerRental(rentalId, user.getUserId(), locker.getLockerId(),
                    bookingDate, start, end, amount, BookingStatus.COMPLETED, PaymentStatus.PAID, null, end));
            payments.add(new PaymentRecord("PAY-" + (paymentSeq++), rentalId, user.getUserId(),
                    amount, bookingDate, PAYMENT_METHODS[i % PAYMENT_METHODS.length], PaymentStatus.PAID));
        }

        // 3 Rejected & 3 Cancelled
        String[] reasons = {
                "Selected zone scheduled for electrical inspection.",
                "Duplicate booking window detected for user quota.",
                "Facility access card requires renewal before allocation."
        };
        for (int i = 0; i < 3; i++) {
            Locker locker = lockers.get(20 + i);
            User user = i == 0 ? users.get(0) : users.get(3 + i);
            LocalDate start = today.minusDays(15 + i * 5);
            LocalDate end = start.plusDays(5);
            LocalDate bookingDate = start.minusDays(2);
            BigDecimal amount = calculateAmount(locker.getPrice(), start, end);
            String rentalId = "BK-" + (rentalSeq++);
            rentals.add(new LockerRental(rentalId, user.getUserId(), locker.getLockerId(),
                    bookingDate, start, end, amount, BookingStatus.REJECTED, PaymentStatus.FAILED, reasons[i], null));
            payments.add(new PaymentRecord("PAY-" + (paymentSeq++), rentalId, user.getUserId(),
                    amount, bookingDate, PAYMENT_METHODS[i % PAYMENT_METHODS.length], PaymentStatus.FAILED));
        }
        for (int i = 0; i < 3; i++) {
            Locker locker = lockers.get(30 + i);
            User user = i == 0 ? users.get(0) : users.get(6 + i);
            LocalDate start = today.minusDays(20 + i * 4);
            LocalDate end = start.plusDays(3);
            LocalDate bookingDate = start.minusDays(1);
            BigDecimal amount = calculateAmount(locker.getPrice(), start, end);
            rentals.add(new LockerRental("BK-" + (rentalSeq++), user.getUserId(), locker.getLockerId(),
                    bookingDate, start, end, amount, BookingStatus.CANCELLED, PaymentStatus.FAILED, null, null));
        }

        rentalRepository.saveAll(rentals);
        paymentRepository.saveAll(payments);

        // Maintenance records for L091..L100 + 3 completed
        String[] issues = {
                "Smart keypad solenoid unresponsive on door latch.",
                "QR optical scanner glass cracked and awaiting replacement.",
                "Low-voltage power bus calibration required on bay controller.",
                "Hinge alignment and steel door damper adjustment.",
                "RFID reader antenna intermittent signal fault.",
                "Internal LED strip short circuit detected during audit.",
                "Electronic lock actuator sticking when cold.",
                "Network PoE port replacement on locker bank spine.",
                "Door gasket seal replacement for moisture protection.",
                "Firmware security patch and keypad sensor replacement."
        };
        List<MaintenanceRecord> maintRecords = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            maintRecords.add(new MaintenanceRecord(
                    "MNT-" + (201 + i),
                    lockers.get(90 + i).getLockerId(),
                    issues[i],
                    today.minusDays(1 + (i % 6)),
                    null,
                    MaintenanceStatus.IN_PROGRESS
            ));
        }
        for (int i = 0; i < 3; i++) {
            maintRecords.add(new MaintenanceRecord(
                    "MNT-" + (190 + i),
                    lockers.get(5 + i).getLockerId(),
                    "Routine preventive lock actuator lubrication and firmware update.",
                    today.minusDays(30 + i * 10),
                    today.minusDays(28 + i * 10),
                    MaintenanceStatus.COMPLETED
            ));
        }
        maintenanceRepository.saveAll(maintRecords);

        // Initial notifications
        notificationRepository.saveAll(List.of(
                new AppNotification("NTF-001", "USR-001", "Locker L061 Allocated",
                        "Your active locker L061 at Main Library is active and expires on " + today.plusDays(4) + ".",
                        NotificationCategory.ALLOCATION, today.minusDays(2), false),
                new AppNotification("NTF-002", "USR-001", "Rental Expiry Reminder",
                        "Locker L061 rental period ends in 4 days. Renew early to keep your reservation.",
                        NotificationCategory.EXPIRY, today, false),
                new AppNotification("NTF-101", "ADMIN", "10 Pending Booking Requests",
                        "Ten locker allocation requests are awaiting review in the Booking Requests queue.",
                        NotificationCategory.BOOKING, today, false),
                new AppNotification("NTF-102", "ADMIN", "Overdue Rentals Detected",
                        "Three active locker rentals have passed their scheduled end dates.",
                        NotificationCategory.EXPIRY, today, false)
        ));

        log.info("Seeded Smart Locker database: {} users, {} lockers, {} rentals.",
                users.size() + 1, lockers.size(), rentals.size());
    }

    private BigDecimal calculateAmount(BigDecimal dailyRate, LocalDate start, LocalDate end) {
        long days = ChronoUnit.DAYS.between(start, end) + 1;
        return dailyRate.multiply(BigDecimal.valueOf(days));
    }
}
