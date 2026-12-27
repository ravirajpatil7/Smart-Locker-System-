package com.smartlocker.service;

import com.smartlocker.dto.Dtos.MaintenanceCompleteRequest;
import com.smartlocker.dto.Dtos.MaintenanceCreateRequest;
import com.smartlocker.exception.ApiException;
import com.smartlocker.model.Locker;
import com.smartlocker.model.MaintenanceRecord;
import com.smartlocker.model.enums.LockerStatus;
import com.smartlocker.model.enums.MaintenanceStatus;
import com.smartlocker.model.enums.NotificationCategory;
import com.smartlocker.repository.LockerRepository;
import com.smartlocker.repository.MaintenanceRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class MaintenanceService {

    private final MaintenanceRecordRepository maintenanceRepository;
    private final LockerRepository lockerRepository;
    private final LockerService lockerService;
    private final NotificationService notificationService;

    public MaintenanceService(
            MaintenanceRecordRepository maintenanceRepository,
            LockerRepository lockerRepository,
            LockerService lockerService,
            NotificationService notificationService
    ) {
        this.maintenanceRepository = maintenanceRepository;
        this.lockerRepository = lockerRepository;
        this.lockerService = lockerService;
        this.notificationService = notificationService;
    }

    public List<MaintenanceRecord> listAll() {
        return maintenanceRepository.findAllByOrderByStartDateDesc();
    }

    @Transactional
    public MaintenanceRecord reportMaintenance(MaintenanceCreateRequest req) {
        Locker locker = lockerService.getLocker(req.lockerId());
        String id = generateNextId();
        LocalDate startDate = req.startDate() != null ? req.startDate() : LocalDate.now();

        MaintenanceRecord record = new MaintenanceRecord(
                id,
                locker.getLockerId(),
                req.issueDescription().trim(),
                startDate,
                null,
                MaintenanceStatus.IN_PROGRESS
        );
        maintenanceRepository.save(record);

        locker.setStatus(LockerStatus.MAINTENANCE);
        lockerRepository.save(locker);

        notificationService.notify(
                "ADMIN",
                "Maintenance Ticket Opened",
                "Locker " + locker.getLockerNumber() + " moved to Maintenance (" + id + ").",
                NotificationCategory.MAINTENANCE
        );
        return record;
    }

    @Transactional
    public MaintenanceRecord completeMaintenance(String maintenanceId, MaintenanceCompleteRequest req) {
        MaintenanceRecord record = maintenanceRepository.findById(maintenanceId)
                .orElseThrow(() -> ApiException.notFound("Maintenance ticket not found: " + maintenanceId));
        if (record.getStatus() == MaintenanceStatus.COMPLETED) {
            throw ApiException.badRequest("Maintenance ticket is already completed.");
        }

        LocalDate completionDate = (req != null && req.completionDate() != null) ? req.completionDate() : LocalDate.now();
        record.setStatus(MaintenanceStatus.COMPLETED);
        record.setCompletionDate(completionDate);
        maintenanceRepository.save(record);

        lockerService.syncLockerStatus(record.getLockerId(), true);
        return record;
    }

    private String generateNextId() {
        long max = maintenanceRepository.findAll().stream()
                .map(MaintenanceRecord::getMaintenanceId)
                .filter(id -> id.startsWith("MNT-"))
                .mapToLong(id -> {
                    try {
                        return Long.parseLong(id.substring(4));
                    } catch (NumberFormatException ignored) {
                        return 200;
                    }
                })
                .max()
                .orElse(200);
        return "MNT-" + (max + 1);
    }
}
