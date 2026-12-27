package com.smartlocker.service;

import com.smartlocker.dto.Dtos.BookingRequest;
import com.smartlocker.dto.Dtos.RejectBookingRequest;
import com.smartlocker.dto.Dtos.RenewBookingRequest;
import com.smartlocker.exception.ApiException;
import com.smartlocker.model.Locker;
import com.smartlocker.model.LockerRental;
import com.smartlocker.model.PaymentRecord;
import com.smartlocker.model.enums.*;
import com.smartlocker.repository.LockerRentalRepository;
import com.smartlocker.repository.PaymentRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class BookingService {

    private static final List<BookingStatus> BLOCKING_STATUSES = List.of(BookingStatus.ACTIVE, BookingStatus.APPROVED);

    private final LockerRentalRepository rentalRepository;
    private final PaymentRecordRepository paymentRepository;
    private final LockerService lockerService;
    private final NotificationService notificationService;

    public BookingService(
            LockerRentalRepository rentalRepository,
            PaymentRecordRepository paymentRepository,
            LockerService lockerService,
            NotificationService notificationService
    ) {
        this.rentalRepository = rentalRepository;
        this.paymentRepository = paymentRepository;
        this.lockerService = lockerService;
        this.notificationService = notificationService;
    }

    public List<LockerRental> getUserBookings(String userId) {
        return rentalRepository.findByUserIdOrderByBookingDateDesc(userId);
    }

    public List<LockerRental> getAllBookings(BookingStatus status) {
        if (status != null) {
            return rentalRepository.findByBookingStatusOrderByBookingDateDesc(status);
        }
        return rentalRepository.findAllByOrderByBookingDateDesc();
    }

    public LockerRental getBooking(String rentalId, String requesterId, boolean isAdmin) {
        LockerRental rental = findRentalOrThrow(rentalId);
        if (!isAdmin && !rental.getUserId().equals(requesterId)) {
            throw ApiException.forbidden("You do not have access to this booking.");
        }
        return rental;
    }

    @Transactional
    public LockerRental submitBooking(String userId, BookingRequest req) {
        if (req.endDate().isBefore(req.startDate())) {
            throw ApiException.badRequest("End date must be on or after the start date.");
        }

        Locker locker = lockerService.getLocker(req.lockerId());
        if (locker.getStatus() != LockerStatus.AVAILABLE) {
            throw ApiException.conflict("Locker " + locker.getLockerNumber() + " is not currently available.");
        }

        boolean overlaps = rentalRepository.existsOverlappingRental(
                locker.getLockerId(), req.startDate(), req.endDate(), BLOCKING_STATUSES, null);
        if (overlaps) {
            throw ApiException.conflict("Selected dates overlap with an existing allocation for locker "
                    + locker.getLockerNumber() + ".");
        }

        long days = ChronoUnit.DAYS.between(req.startDate(), req.endDate()) + 1;
        BigDecimal totalAmount = locker.getPrice().multiply(BigDecimal.valueOf(days));
        String rentalId = generateNextId("BK-", 1000, rentalRepository.findAll().stream().map(LockerRental::getRentalId).toList());
        String paymentId = generateNextId("PAY-", 5000, paymentRepository.findAll().stream().map(PaymentRecord::getPaymentId).toList());
        LocalDate today = LocalDate.now();

        LockerRental rental = new LockerRental(
                rentalId,
                userId,
                locker.getLockerId(),
                today,
                req.startDate(),
                req.endDate(),
                totalAmount,
                BookingStatus.PENDING,
                PaymentStatus.PENDING,
                null,
                null
        );
        rentalRepository.save(rental);

        PaymentRecord payment = new PaymentRecord(
                paymentId,
                rentalId,
                userId,
                totalAmount,
                today,
                req.paymentMethod(),
                PaymentStatus.PENDING
        );
        paymentRepository.save(payment);

        notificationService.notify(
                userId,
                "Booking Request Submitted",
                "Request " + rentalId + " for locker " + locker.getLockerNumber()
                        + " (₹" + totalAmount.toPlainString() + ") is awaiting admin approval.",
                NotificationCategory.BOOKING
        );
        notificationService.notify(
                "ADMIN",
                "New Booking Request",
                "Request " + rentalId + " submitted for locker " + locker.getLockerNumber() + ".",
                NotificationCategory.BOOKING
        );

        return rental;
    }

    @Transactional
    public LockerRental approveBooking(String rentalId) {
        LockerRental rental = findRentalOrThrow(rentalId);
        if (rental.getBookingStatus() != BookingStatus.PENDING) {
            throw ApiException.badRequest("Only pending bookings can be approved.");
        }

        Locker locker = lockerService.getLocker(rental.getLockerId());
        if (locker.getStatus() == LockerStatus.MAINTENANCE) {
            throw ApiException.conflict("Cannot approve booking while locker is in maintenance.");
        }

        boolean overlaps = rentalRepository.existsOverlappingRental(
                locker.getLockerId(), rental.getStartDate(), rental.getEndDate(), BLOCKING_STATUSES, rental.getRentalId());
        if (overlaps) {
            throw ApiException.conflict("Cannot approve: date window overlaps another active/approved rental.");
        }

        rental.setBookingStatus(BookingStatus.ACTIVE);
        rental.setPaymentStatus(PaymentStatus.PAID);
        rentalRepository.save(rental);

        for (PaymentRecord p : paymentRepository.findByRentalId(rentalId)) {
            if (p.getPaymentStatus() == PaymentStatus.PENDING) {
                p.setPaymentStatus(PaymentStatus.PAID);
                paymentRepository.save(p);
            }
        }

        lockerService.syncLockerStatus(locker.getLockerId(), false);

        notificationService.notify(
                rental.getUserId(),
                "Booking Approved & Allocated",
                "Your booking " + rentalId + " for locker " + locker.getLockerNumber()
                        + " is now Active through " + rental.getEndDate() + ".",
                NotificationCategory.ALLOCATION
        );
        return rental;
    }

    @Transactional
    public LockerRental rejectBooking(String rentalId, RejectBookingRequest req) {
        LockerRental rental = findRentalOrThrow(rentalId);
        if (rental.getBookingStatus() != BookingStatus.PENDING) {
            throw ApiException.badRequest("Only pending bookings can be rejected.");
        }

        rental.setBookingStatus(BookingStatus.REJECTED);
        rental.setPaymentStatus(PaymentStatus.FAILED);
        rental.setRejectionReason(req.reason().trim());
        rentalRepository.save(rental);

        for (PaymentRecord p : paymentRepository.findByRentalId(rentalId)) {
            if (p.getPaymentStatus() == PaymentStatus.PENDING) {
                p.setPaymentStatus(PaymentStatus.FAILED);
                paymentRepository.save(p);
            }
        }

        Locker locker = lockerService.getLocker(rental.getLockerId());
        notificationService.notify(
                rental.getUserId(),
                "Booking Request Rejected",
                "Request " + rentalId + " for locker " + locker.getLockerNumber()
                        + " was rejected. Reason: " + req.reason().trim(),
                NotificationCategory.REJECTION
        );
        return rental;
    }

    @Transactional
    public LockerRental cancelBooking(String rentalId, String requesterId, boolean isAdmin) {
        LockerRental rental = getBooking(rentalId, requesterId, isAdmin);
        if (rental.getBookingStatus() != BookingStatus.PENDING && rental.getBookingStatus() != BookingStatus.APPROVED) {
            throw ApiException.badRequest("Only pending or approved bookings can be cancelled.");
        }

        rental.setBookingStatus(BookingStatus.CANCELLED);
        rental.setPaymentStatus(PaymentStatus.FAILED);
        rentalRepository.save(rental);

        for (PaymentRecord p : paymentRepository.findByRentalId(rentalId)) {
            if (p.getPaymentStatus() == PaymentStatus.PENDING) {
                p.setPaymentStatus(PaymentStatus.FAILED);
                paymentRepository.save(p);
            }
        }

        lockerService.syncLockerStatus(rental.getLockerId(), false);
        return rental;
    }

    @Transactional
    public LockerRental renewBooking(String rentalId, String requesterId, boolean isAdmin, RenewBookingRequest req) {
        LockerRental rental = getBooking(rentalId, requesterId, isAdmin);
        if (rental.getBookingStatus() != BookingStatus.ACTIVE && rental.getBookingStatus() != BookingStatus.APPROVED) {
            throw ApiException.badRequest("Only active or approved bookings can be renewed.");
        }

        LocalDate newEndDate = rental.getEndDate().plusDays(req.extraDays());
        boolean overlaps = rentalRepository.existsOverlappingRental(
                rental.getLockerId(), rental.getStartDate(), newEndDate, BLOCKING_STATUSES, rental.getRentalId());
        if (overlaps) {
            throw ApiException.conflict("Extension overlaps with another scheduled reservation.");
        }

        Locker locker = lockerService.getLocker(rental.getLockerId());
        BigDecimal extraCharge = locker.getPrice().multiply(BigDecimal.valueOf(req.extraDays()));

        rental.setEndDate(newEndDate);
        rental.setAmount(rental.getAmount().add(extraCharge));
        rental.setPaymentStatus(PaymentStatus.PAID);
        rentalRepository.save(rental);

        String paymentId = generateNextId("PAY-", 5000, paymentRepository.findAll().stream().map(PaymentRecord::getPaymentId).toList());
        PaymentRecord payment = new PaymentRecord(
                paymentId,
                rentalId,
                rental.getUserId(),
                extraCharge,
                LocalDate.now(),
                req.paymentMethod(),
                PaymentStatus.PAID
        );
        paymentRepository.save(payment);

        notificationService.notify(
                rental.getUserId(),
                "Rental Renewed",
                "Locker " + locker.getLockerNumber() + " extended by " + req.extraDays()
                        + " days (new expiry: " + newEndDate + ", fee: ₹" + extraCharge.toPlainString() + ").",
                NotificationCategory.RENEWAL
        );
        return rental;
    }

    @Transactional
    public void requestRelease(String rentalId, String userId) {
        LockerRental rental = getBooking(rentalId, userId, false);
        if (rental.getBookingStatus() != BookingStatus.ACTIVE) {
            throw ApiException.badRequest("Only active rentals can request release.");
        }
        Locker locker = lockerService.getLocker(rental.getLockerId());
        notificationService.notify(
                "ADMIN",
                "Locker Release Requested",
                "User " + userId + " requested early release for locker " + locker.getLockerNumber()
                        + " (" + rentalId + ").",
                NotificationCategory.ALLOCATION
        );
    }

    @Transactional
    public LockerRental completeRental(String rentalId) {
        LockerRental rental = findRentalOrThrow(rentalId);
        if (rental.getBookingStatus() != BookingStatus.ACTIVE) {
            throw ApiException.badRequest("Only active rentals can be completed.");
        }

        rental.setBookingStatus(BookingStatus.COMPLETED);
        rental.setCompletionDate(LocalDate.now());
        rentalRepository.save(rental);

        Locker locker = lockerService.syncLockerStatus(rental.getLockerId(), false);
        notificationService.notify(
                rental.getUserId(),
                "Rental Completed",
                "Your rental " + rentalId + " for locker " + locker.getLockerNumber() + " has been completed.",
                NotificationCategory.ALLOCATION
        );
        return rental;
    }

    public LockerRental findRentalOrThrow(String rentalId) {
        return rentalRepository.findById(rentalId)
                .orElseThrow(() -> ApiException.notFound("Booking not found: " + rentalId));
    }

    private String generateNextId(String prefix, long base, List<String> existingIds) {
        long max = existingIds.stream()
                .filter(id -> id.startsWith(prefix))
                .mapToLong(id -> {
                    try {
                        return Long.parseLong(id.substring(prefix.length()));
                    } catch (NumberFormatException ignored) {
                        return base;
                    }
                })
                .max()
                .orElse(base);
        return prefix + (max + 1);
    }
}
