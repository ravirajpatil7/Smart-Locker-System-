package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.ApiMessage;
import com.smartlocker.dto.Dtos.LockerRequest;
import com.smartlocker.dto.Dtos.LockerUpdateRequest;
import com.smartlocker.model.Locker;
import com.smartlocker.model.enums.LockerSize;
import com.smartlocker.model.enums.LockerStatus;
import com.smartlocker.service.LockerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class LockerController {

    private final LockerService lockerService;

    public LockerController(LockerService lockerService) {
        this.lockerService = lockerService;
    }

    @GetMapping("/lockers")
    public List<Locker> listLockers(
            @RequestParam(required = false) String location,
            @RequestParam(required = false) LockerSize size,
            @RequestParam(required = false) LockerStatus status,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String query
    ) {
        return lockerService.searchLockers(location, size, status, minPrice, maxPrice, query);
    }

    @GetMapping("/lockers/{lockerId}")
    public Locker getLocker(@PathVariable String lockerId) {
        return lockerService.getLocker(lockerId);
    }

    @PostMapping("/admin/lockers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Locker> createLocker(@Valid @RequestBody LockerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(lockerService.createLocker(request));
    }

    @PutMapping("/admin/lockers/{lockerId}")
    @PreAuthorize("hasRole('ADMIN')")
    public Locker updateLocker(
            @PathVariable String lockerId,
            @Valid @RequestBody LockerUpdateRequest request
    ) {
        return lockerService.updateLocker(lockerId, request);
    }

    @DeleteMapping("/admin/lockers/{lockerId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiMessage deleteLocker(@PathVariable String lockerId) {
        lockerService.deleteLocker(lockerId);
        return new ApiMessage(true, "Locker " + lockerId + " deleted.");
    }
}
