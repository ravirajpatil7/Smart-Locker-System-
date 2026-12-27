package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.AdminDashboardSummary;
import com.smartlocker.dto.Dtos.UserDashboardSummary;
import com.smartlocker.security.UserPrincipal;
import com.smartlocker.service.DashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard/user")
    public UserDashboardSummary userSummary(@AuthenticationPrincipal UserPrincipal principal) {
        return dashboardService.getUserSummary(principal.userId());
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    public AdminDashboardSummary adminSummary() {
        return dashboardService.getAdminSummary();
    }
}
