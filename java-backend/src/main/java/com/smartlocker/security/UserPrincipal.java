package com.smartlocker.security;

import com.smartlocker.model.enums.UserRole;

public record UserPrincipal(String userId, String email, UserRole role) {
    public boolean isAdmin() {
        return role == UserRole.ADMIN;
    }
}
