package com.smartlocker.model;

import com.smartlocker.model.enums.BookingStatus;
import com.smartlocker.model.enums.PaymentStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
    name = "locker_rentals",
    indexes = {
        @Index(name = "idx_rental_locker_dates", columnList = "locker_id,start_date,end_date"),
        @Index(name = "idx_rental_user", columnList = "user_id")
    }
)
public class LockerRental {

    @Id
    @Column(name = "rental_id", length = 32, nullable = false)
    private String rentalId;

    @Column(name = "user_id", nullable = false, length = 32)
    private String userId;

    @Column(name = "locker_id", nullable = false, length = 32)
    private String lockerId;

    @Column(name = "booking_date", nullable = false)
    private LocalDate bookingDate;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    /** Total rental amount in INR. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "booking_status", nullable = false, length = 24)
    private BookingStatus bookingStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 24)
    private PaymentStatus paymentStatus;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "completion_date")
    private LocalDate completionDate;

    public LockerRental() {
    }

    public LockerRental(String rentalId, String userId, String lockerId, LocalDate bookingDate,
                        LocalDate startDate, LocalDate endDate, BigDecimal amount,
                        BookingStatus bookingStatus, PaymentStatus paymentStatus,
                        String rejectionReason, LocalDate completionDate) {
        this.rentalId = rentalId;
        this.userId = userId;
        this.lockerId = lockerId;
        this.bookingDate = bookingDate;
        this.startDate = startDate;
        this.endDate = endDate;
        this.amount = amount;
        this.bookingStatus = bookingStatus;
        this.paymentStatus = paymentStatus;
        this.rejectionReason = rejectionReason;
        this.completionDate = completionDate;
    }

    public String getRentalId() { return rentalId; }
    public void setRentalId(String rentalId) { this.rentalId = rentalId; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getLockerId() { return lockerId; }
    public void setLockerId(String lockerId) { this.lockerId = lockerId; }

    public LocalDate getBookingDate() { return bookingDate; }
    public void setBookingDate(LocalDate bookingDate) { this.bookingDate = bookingDate; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public BookingStatus getBookingStatus() { return bookingStatus; }
    public void setBookingStatus(BookingStatus bookingStatus) { this.bookingStatus = bookingStatus; }

    public PaymentStatus getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(PaymentStatus paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }

    public LocalDate getCompletionDate() { return completionDate; }
    public void setCompletionDate(LocalDate completionDate) { this.completionDate = completionDate; }
}
