package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.*;
import com.smartlocker.model.LockerRental;
import com.smartlocker.model.enums.BookingStatus;
import com.smartlocker.security.UserPrincipal;
import com.smartlocker.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/bookings/my")
    public List<LockerRental> myBookings(@AuthenticationPrincipal UserPrincipal principal) {
        return bookingService.getUserBookings(principal.userId());
    }

    @GetMapping("/bookings/{rentalId}")
    public LockerRental getBooking(
            @PathVariable String rentalId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return bookingService.getBooking(rentalId, principal.userId(), principal.isAdmin());
    }

    @PostMapping("/bookings")
    public ResponseEntity<LockerRental> submitBooking(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BookingRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.submitBooking(principal.userId(), request));
    }

    @PostMapping("/bookings/{rentalId}/cancel")
    public LockerRental cancelBooking(
            @PathVariable String rentalId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return bookingService.cancelBooking(rentalId, principal.userId(), principal.isAdmin());
    }

    @PostMapping("/bookings/{rentalId}/renew")
    public LockerRental renewBooking(
            @PathVariable String rentalId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RenewBookingRequest request
    ) {
        return bookingService.renewBooking(rentalId, principal.userId(), principal.isAdmin(), request);
    }

    @PostMapping("/bookings/{rentalId}/request-release")
    public ApiMessage requestRelease(
            @PathVariable String rentalId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        bookingService.requestRelease(rentalId, principal.userId());
        return new ApiMessage(true, "Release request sent to administrator.");
    }

    // --- Admin booking management ---

    @GetMapping("/admin/bookings")
    @PreAuthorize("hasRole('ADMIN')")
    public List<LockerRental> allBookings(@RequestParam(required = false) BookingStatus status) {
        return bookingService.getAllBookings(status);
    }

    @PostMapping("/admin/bookings/{rentalId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public LockerRental approveBooking(@PathVariable String rentalId) {
        return bookingService.approveBooking(rentalId);
    }

    @PostMapping("/admin/bookings/{rentalId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public LockerRental rejectBooking(
            @PathVariable String rentalId,
            @Valid @RequestBody RejectBookingRequest request
    ) {
        return bookingService.rejectBooking(rentalId, request);
    }

    @PostMapping("/admin/bookings/{rentalId}/complete")
    @PreAuthorize("hasRole('ADMIN')")
    public LockerRental completeRental(@PathVariable String rentalId) {
        return bookingService.completeRental(rentalId);
    }
}
