package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.PaymentStatusUpdateRequest;
import com.smartlocker.model.PaymentRecord;
import com.smartlocker.security.UserPrincipal;
import com.smartlocker.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/payments/my")
    public List<PaymentRecord> myPayments(@AuthenticationPrincipal UserPrincipal principal) {
        return paymentService.listForUser(principal.userId());
    }

    @GetMapping("/admin/payments")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PaymentRecord> allPayments() {
        return paymentService.listAll();
    }

    @PatchMapping("/admin/payments/{paymentId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public PaymentRecord updateStatus(
            @PathVariable String paymentId,
            @Valid @RequestBody PaymentStatusUpdateRequest request
    ) {
        return paymentService.updateStatus(paymentId, request.status());
    }
}
