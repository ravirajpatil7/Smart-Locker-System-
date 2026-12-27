package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.MaintenanceCompleteRequest;
import com.smartlocker.dto.Dtos.MaintenanceCreateRequest;
import com.smartlocker.model.MaintenanceRecord;
import com.smartlocker.service.MaintenanceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/maintenance")
@PreAuthorize("hasRole('ADMIN')")
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    public MaintenanceController(MaintenanceService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @GetMapping
    public List<MaintenanceRecord> listAll() {
        return maintenanceService.listAll();
    }

    @PostMapping
    public ResponseEntity<MaintenanceRecord> report(@Valid @RequestBody MaintenanceCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(maintenanceService.reportMaintenance(request));
    }

    @PostMapping("/{maintenanceId}/complete")
    public MaintenanceRecord complete(
            @PathVariable String maintenanceId,
            @RequestBody(required = false) MaintenanceCompleteRequest request
    ) {
        return maintenanceService.completeMaintenance(maintenanceId, request);
    }
}
