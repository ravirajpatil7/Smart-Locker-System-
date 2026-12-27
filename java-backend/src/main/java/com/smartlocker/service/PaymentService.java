package com.smartlocker.service;

import com.smartlocker.exception.ApiException;
import com.smartlocker.model.PaymentRecord;
import com.smartlocker.model.enums.PaymentStatus;
import com.smartlocker.repository.LockerRentalRepository;
import com.smartlocker.repository.PaymentRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PaymentService {

    private final PaymentRecordRepository paymentRepository;
    private final LockerRentalRepository rentalRepository;

    public PaymentService(PaymentRecordRepository paymentRepository, LockerRentalRepository rentalRepository) {
        this.paymentRepository = paymentRepository;
        this.rentalRepository = rentalRepository;
    }

    public List<PaymentRecord> listAll() {
        return paymentRepository.findAllByOrderByPaymentDateDesc();
    }

    public List<PaymentRecord> listForUser(String userId) {
        return paymentRepository.findByUserIdOrderByPaymentDateDesc(userId);
    }

    @Transactional
    public PaymentRecord updateStatus(String paymentId, PaymentStatus status) {
        PaymentRecord payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment not found: " + paymentId));
        payment.setPaymentStatus(status);
        paymentRepository.save(payment);

        rentalRepository.findById(payment.getRentalId()).ifPresent(rental -> {
            rental.setPaymentStatus(status);
            rentalRepository.save(rental);
        });
        return payment;
    }
}
