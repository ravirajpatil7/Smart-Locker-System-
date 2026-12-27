package com.smartlocker.repository;

import com.smartlocker.model.User;
import com.smartlocker.model.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    long countByRole(UserRole role);
    List<User> findByRoleOrderByRegistrationDateDesc(UserRole role);
}
