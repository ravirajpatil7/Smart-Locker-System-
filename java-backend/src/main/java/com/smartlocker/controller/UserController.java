package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.AdminUpdateUserRequest;
import com.smartlocker.dto.Dtos.UpdateProfileRequest;
import com.smartlocker.dto.Dtos.UserResponse;
import com.smartlocker.security.UserPrincipal;
import com.smartlocker.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @PutMapping("/profile")
    public UserResponse updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return authService.updateProfile(principal.userId(), request);
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserResponse> listUsers() {
        return authService.listAllUsers();
    }

    @PutMapping("/admin/users/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse updateUser(
            @PathVariable String userId,
            @Valid @RequestBody AdminUpdateUserRequest request
    ) {
        return authService.adminUpdateUser(userId, request);
    }

    @PostMapping("/admin/users/{userId}/toggle-status")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse toggleUserStatus(@PathVariable String userId) {
        return authService.toggleUserStatus(userId);
    }
}
