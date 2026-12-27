package com.smartlocker.dto;

import com.smartlocker.model.enums.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class Dtos {

    private Dtos() {
    }

    // --- Generic API responses ---
    public record ApiMessage(boolean ok, String message) {}

    public record ErrorResponse(int status, String error, String message, String path) {}

    // --- Auth ---
    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(min = 7, max = 40) String phone,
            @NotBlank @Size(min = 6, max = 100) String password
    ) {}

    public record AuthResponse(String token, UserResponse user) {}

    // --- Users ---
    public record UserResponse(
            String userId,
            String name,
            String email,
            String phone,
            UserRole role,
            UserStatus status,
            LocalDate registrationDate
    ) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Size(min = 7, max = 40) String phone
    ) {}

    public record AdminUpdateUserRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Size(min = 7, max = 40) String phone,
            @NotNull UserStatus status
    ) {}

    // --- Lockers ---
    public record LockerRequest(
            @NotBlank @Size(max = 32) String lockerNumber,
            @NotBlank @Size(max = 120) String location,
            @NotNull LockerSize size,
            @NotNull @DecimalMin("1.00") BigDecimal price,
            @NotNull LockerStatus status,
            @NotBlank @Size(max = 500) String description
    ) {}

    public record LockerUpdateRequest(
            @Size(max = 32) String lockerNumber,
            @Size(max = 120) String location,
            LockerSize size,
            @DecimalMin("1.00") BigDecimal price,
            LockerStatus status,
            @Size(max = 500) String description
    ) {}

    // --- Bookings & Rentals ---
    public record BookingRequest(
            @NotBlank String lockerId,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            @NotNull PaymentMethod paymentMethod
    ) {}

    public record RenewBookingRequest(
            @Min(1) @Max(365) int extraDays,
            @NotNull PaymentMethod paymentMethod
    ) {}

    public record RejectBookingRequest(
            @NotBlank @Size(min = 3, max = 500) String reason
    ) {}

    // --- Maintenance ---
    public record MaintenanceCreateRequest(
            @NotBlank String lockerId,
            @NotBlank @Size(min = 5, max = 600) String issueDescription,
            LocalDate startDate
    ) {}

    public record MaintenanceCompleteRequest(
            LocalDate completionDate
    ) {}

    // --- Payments ---
    public record PaymentStatusUpdateRequest(
            @NotNull PaymentStatus status
    ) {}

    // --- Dashboards ---
    public record MonthlyRevenuePoint(String month, BigDecimal revenueInr, long bookings) {}

    public record AdminDashboardSummary(
            long totalLockers,
            long availableLockers,
            long occupiedLockers,
            long reservedLockers,
            long maintenanceLockers,
            long totalUsers,
            long pendingRequests,
            long overdueRentals,
            BigDecimal totalRevenueInr,
            String currency,
            Map<String, Long> statusDistribution,
            List<MonthlyRevenuePoint> monthlyRevenue
    ) {}

    public record UserDashboardSummary(
            long totalBookings,
            long activeLockers,
            long pendingRequests,
            long completedRentals,
            long unreadNotifications,
            BigDecimal totalSpentInr,
            String currency
    ) {}
}
