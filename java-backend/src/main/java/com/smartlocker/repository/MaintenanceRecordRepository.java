package com.smartlocker.repository;

import com.smartlocker.model.MaintenanceRecord;
import com.smartlocker.model.enums.MaintenanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceRecordRepository extends JpaRepository<MaintenanceRecord, String> {
    List<MaintenanceRecord> findAllByOrderByStartDateDesc();
    List<MaintenanceRecord> findByLockerIdAndStatus(String lockerId, MaintenanceStatus status);
    boolean existsByLockerIdAndStatus(String lockerId, MaintenanceStatus status);
}
