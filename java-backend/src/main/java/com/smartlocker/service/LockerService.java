package com.smartlocker.service;

import com.smartlocker.dto.Dtos.LockerRequest;
import com.smartlocker.dto.Dtos.LockerUpdateRequest;
import com.smartlocker.exception.ApiException;
import com.smartlocker.model.Locker;
import com.smartlocker.model.LockerRental;
import com.smartlocker.model.enums.BookingStatus;
import com.smartlocker.model.enums.LockerSize;
import com.smartlocker.model.enums.LockerStatus;
import com.smartlocker.model.enums.MaintenanceStatus;
import com.smartlocker.repository.LockerRentalRepository;
import com.smartlocker.repository.LockerRepository;
import com.smartlocker.repository.MaintenanceRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class LockerService {

    private final LockerRepository lockerRepository;
    private final LockerRentalRepository rentalRepository;
    private final MaintenanceRecordRepository maintenanceRepository;

    public LockerService(
            LockerRepository lockerRepository,
            LockerRentalRepository rentalRepository,
            MaintenanceRecordRepository maintenanceRepository
    ) {
        this.lockerRepository = lockerRepository;
        this.rentalRepository = rentalRepository;
        this.maintenanceRepository = maintenanceRepository;
    }

    public List<Locker> searchLockers(
            String location,
            LockerSize size,
            LockerStatus status,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String query
    ) {
        String loc = (location == null || location.isBlank()) ? null : location.trim();
        String q = (query == null || query.isBlank()) ? null : query.trim();
        return lockerRepository.searchLockers(loc, size, status, minPrice, maxPrice, q);
    }

    public Locker getLocker(String lockerId) {
        return lockerRepository.findById(lockerId)
                .orElseThrow(() -> ApiException.notFound("Locker not found: " + lockerId));
    }

    @Transactional
    public Locker createLocker(LockerRequest req) {
        if (lockerRepository.existsByLockerNumberIgnoreCase(req.lockerNumber().trim())) {
            throw ApiException.conflict("Locker number already exists: " + req.lockerNumber());
        }
        Locker locker = new Locker(
                generateNextLockerId(),
                req.lockerNumber().trim().toUpperCase(),
                req.location().trim(),
                req.size(),
                req.price(),
                req.status(),
                req.description().trim()
        );
        return lockerRepository.save(locker);
    }

    @Transactional
    public Locker updateLocker(String lockerId, LockerUpdateRequest req) {
        Locker locker = getLocker(lockerId);
        if (req.lockerNumber() != null && !req.lockerNumber().isBlank()) {
            String normalized = req.lockerNumber().trim().toUpperCase();
            if (!locker.getLockerNumber().equalsIgnoreCase(normalized)
                    && lockerRepository.existsByLockerNumberIgnoreCase(normalized)) {
                throw ApiException.conflict("Locker number already exists: " + normalized);
            }
            locker.setLockerNumber(normalized);
        }
        if (req.location() != null && !req.location().isBlank()) {
            locker.setLocation(req.location().trim());
        }
        if (req.size() != null) {
            locker.setSize(req.size());
        }
        if (req.price() != null) {
            locker.setPrice(req.price());
        }
        if (req.status() != null) {
            locker.setStatus(req.status());
        }
        if (req.description() != null && !req.description().isBlank()) {
            locker.setDescription(req.description().trim());
        }
        return lockerRepository.save(locker);
    }

    @Transactional
    public void deleteLocker(String lockerId) {
        Locker locker = getLocker(lockerId);
        boolean hasActive = rentalRepository.findByLockerId(lockerId).stream()
                .anyMatch(r -> r.getBookingStatus() == BookingStatus.ACTIVE
                        || r.getBookingStatus() == BookingStatus.APPROVED);
        if (hasActive) {
            throw ApiException.conflict("Cannot delete locker with active or approved bookings.");
        }
        lockerRepository.delete(locker);
    }

    @Transactional
    public Locker syncLockerStatus(String lockerId, boolean clearMaintenanceFlag) {
        Locker locker = getLocker(lockerId);
        boolean inMaintenance = maintenanceRepository.existsByLockerIdAndStatus(lockerId, MaintenanceStatus.IN_PROGRESS);
        if (inMaintenance || (!clearMaintenanceFlag && locker.getStatus() == LockerStatus.MAINTENANCE)) {
            locker.setStatus(LockerStatus.MAINTENANCE);
            return lockerRepository.save(locker);
        }
        List<LockerRental> rentals = rentalRepository.findByLockerId(lockerId);
        boolean hasActive = rentals.stream().anyMatch(r -> r.getBookingStatus() == BookingStatus.ACTIVE);
        boolean hasApproved = rentals.stream().anyMatch(r -> r.getBookingStatus() == BookingStatus.APPROVED);

        if (hasActive) {
            locker.setStatus(LockerStatus.OCCUPIED);
        } else if (hasApproved) {
            locker.setStatus(LockerStatus.RESERVED);
        } else {
            locker.setStatus(LockerStatus.AVAILABLE);
        }
        return lockerRepository.save(locker);
    }

    private String generateNextLockerId() {
        long max = lockerRepository.findAll().stream()
                .map(Locker::getLockerId)
                .filter(id -> id.startsWith("LOC-"))
                .mapToLong(id -> {
                    try {
                        return Long.parseLong(id.substring(4));
                    } catch (NumberFormatException ignored) {
                        return 0;
                    }
                })
                .max()
                .orElse(0);
        return String.format("LOC-%03d", max + 1);
    }
}
