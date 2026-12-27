package com.smartlocker.repository;

import com.smartlocker.model.PaymentRecord;
import com.smartlocker.model.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRecordRepository extends JpaRepository<PaymentRecord, String> {
    List<PaymentRecord> findAllByOrderByPaymentDateDesc();
    List<PaymentRecord> findByUserIdOrderByPaymentDateDesc(String userId);
    List<PaymentRecord> findByRentalId(String rentalId);
    List<PaymentRecord> findByPaymentStatus(PaymentStatus status);
}
