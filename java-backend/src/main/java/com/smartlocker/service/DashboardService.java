package com.smartlocker.service;

import com.smartlocker.dto.Dtos.AdminDashboardSummary;
import com.smartlocker.dto.Dtos.MonthlyRevenuePoint;
import com.smartlocker.dto.Dtos.UserDashboardSummary;
import com.smartlocker.model.LockerRental;
import com.smartlocker.model.PaymentRecord;
import com.smartlocker.model.enums.*;
import com.smartlocker.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class DashboardService {

    private final LockerRepository lockerRepository;
    private final UserRepository userRepository;
    private final LockerRentalRepository rentalRepository;
    private final PaymentRecordRepository paymentRepository;
    private final AppNotificationRepository notificationRepository;

    public DashboardService(
            LockerRepository lockerRepository,
            UserRepository userRepository,
            LockerRentalRepository rentalRepository,
            PaymentRecordRepository paymentRepository,
            AppNotificationRepository notificationRepository
    ) {
        this.lockerRepository = lockerRepository;
        this.userRepository = userRepository;
        this.rentalRepository = rentalRepository;
        this.paymentRepository = paymentRepository;
        this.notificationRepository = notificationRepository;
    }

    public AdminDashboardSummary getAdminSummary() {
        long available = lockerRepository.countByStatus(LockerStatus.AVAILABLE);
        long occupied = lockerRepository.countByStatus(LockerStatus.OCCUPIED);
        long reserved = lockerRepository.countByStatus(LockerStatus.RESERVED);
        long maintenance = lockerRepository.countByStatus(LockerStatus.MAINTENANCE);
        long totalLockers = available + occupied + reserved + maintenance;
        long totalUsers = userRepository.countByRole(UserRole.USER);
        long pendingRequests = rentalRepository.countByBookingStatus(BookingStatus.PENDING);

        LocalDate today = LocalDate.now();
        long overdueRentals = rentalRepository.findByBookingStatusOrderByBookingDateDesc(BookingStatus.ACTIVE).stream()
                .filter(r -> r.getEndDate().isBefore(today))
                .count();

        List<PaymentRecord> paidPayments = paymentRepository.findByPaymentStatus(PaymentStatus.PAID);
        BigDecimal totalRevenue = paidPayments.stream()
                .map(PaymentRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Long> distribution = new LinkedHashMap<>();
        distribution.put("Available", available);
        distribution.put("Occupied", occupied);
        distribution.put("Reserved", reserved);
        distribution.put("Maintenance", maintenance);

        List<MonthlyRevenuePoint> monthlyRevenue = new ArrayList<>();
        YearMonth currentMonth = YearMonth.now();
        List<LockerRental> allRentals = rentalRepository.findAll();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = currentMonth.minusMonths(i);
            BigDecimal monthRevenue = paidPayments.stream()
                    .filter(p -> YearMonth.from(p.getPaymentDate()).equals(ym))
                    .map(PaymentRecord::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            long monthBookings = allRentals.stream()
                    .filter(r -> YearMonth.from(r.getBookingDate()).equals(ym))
                    .count();
            String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + ym.getYear();
            monthlyRevenue.add(new MonthlyRevenuePoint(label, monthRevenue, monthBookings));
        }

        return new AdminDashboardSummary(
                totalLockers,
                available,
                occupied,
                reserved,
                maintenance,
                totalUsers,
                pendingRequests,
                overdueRentals,
                totalRevenue,
                "INR",
                distribution,
                monthlyRevenue
        );
    }

    public UserDashboardSummary getUserSummary(String userId) {
        long total = rentalRepository.countByUserId(userId);
        long active = rentalRepository.countByUserIdAndBookingStatus(userId, BookingStatus.ACTIVE);
        long pending = rentalRepository.countByUserIdAndBookingStatus(userId, BookingStatus.PENDING);
        long completed = rentalRepository.countByUserIdAndBookingStatus(userId, BookingStatus.COMPLETED);
        long unread = notificationRepository.countByRecipientIdAndReadFalse(userId);

        BigDecimal totalSpent = paymentRepository.findByUserIdOrderByPaymentDateDesc(userId).stream()
                .filter(p -> p.getPaymentStatus() == PaymentStatus.PAID)
                .map(PaymentRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new UserDashboardSummary(total, active, pending, completed, unread, totalSpent, "INR");
    }
}
