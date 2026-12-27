package com.smartlocker.service;

import com.smartlocker.dto.Dtos.*;
import com.smartlocker.exception.ApiException;
import com.smartlocker.model.User;
import com.smartlocker.model.enums.UserRole;
import com.smartlocker.model.enums.UserStatus;
import com.smartlocker.repository.UserRepository;
import com.smartlocker.security.JwtService;
import com.smartlocker.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }
        if (user.getStatus() == UserStatus.INACTIVE) {
            throw ApiException.forbidden("This account is inactive. Please contact an administrator.");
        }

        String token = jwtService.generateToken(new UserPrincipal(user.getUserId(), user.getEmail(), user.getRole()));
        return new AuthResponse(token, toResponse(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        String userId = generateNextUserId();
        User user = new User(
                userId,
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                request.phone().trim(),
                UserRole.USER,
                UserStatus.ACTIVE,
                LocalDate.now()
        );
        userRepository.save(user);

        String token = jwtService.generateToken(new UserPrincipal(user.getUserId(), user.getEmail(), user.getRole()));
        return new AuthResponse(token, toResponse(user));
    }

    public UserResponse getCurrentUser(String userId) {
        return toResponse(findUserOrThrow(userId));
    }

    @Transactional
    public UserResponse updateProfile(String userId, UpdateProfileRequest request) {
        User user = findUserOrThrow(userId);
        user.setName(request.name().trim());
        user.setPhone(request.phone().trim());
        return toResponse(userRepository.save(user));
    }

    public List<UserResponse> listAllUsers() {
        return userRepository.findByRoleOrderByRegistrationDateDesc(UserRole.USER).stream()
                .map(AuthService::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse adminUpdateUser(String userId, AdminUpdateUserRequest request) {
        User user = findUserOrThrow(userId);
        String newEmail = request.email().trim().toLowerCase();
        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw ApiException.conflict("Another account already uses this email address.");
        }
        user.setName(request.name().trim());
        user.setEmail(newEmail);
        user.setPhone(request.phone().trim());
        user.setStatus(request.status());
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse toggleUserStatus(String userId) {
        User user = findUserOrThrow(userId);
        if (user.getRole() == UserRole.ADMIN) {
            throw ApiException.badRequest("Cannot deactivate an administrator account.");
        }
        user.setStatus(user.getStatus() == UserStatus.ACTIVE ? UserStatus.INACTIVE : UserStatus.ACTIVE);
        return toResponse(userRepository.save(user));
    }

    public User findUserOrThrow(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found: " + userId));
    }

    private String generateNextUserId() {
        long max = userRepository.findAll().stream()
                .map(User::getUserId)
                .filter(id -> id.startsWith("USR-"))
                .mapToLong(id -> {
                    try {
                        return Long.parseLong(id.substring(4));
                    } catch (NumberFormatException ignored) {
                        return 0;
                    }
                })
                .max()
                .orElse(0);
        return String.format("USR-%03d", max + 1);
    }

    public static UserResponse toResponse(User u) {
        return new UserResponse(
                u.getUserId(),
                u.getName(),
                u.getEmail(),
                u.getPhone(),
                u.getRole(),
                u.getStatus(),
                u.getRegistrationDate()
        );
    }
}
