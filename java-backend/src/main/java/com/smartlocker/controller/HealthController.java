package com.smartlocker.controller;

import com.smartlocker.config.DatabaseConnectionVerifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;
    private final String dbName;
    private final String instanceConnectionName;
    private final String ipTypes;

    public HealthController(
            JdbcTemplate jdbcTemplate,
            @Value("${DB_NAME:smartlocker}") String dbName,
            @Value("${INSTANCE_CONNECTION_NAME:}") String instanceConnectionName,
            @Value("${CLOUD_SQL_IP_TYPES:PUBLIC}") String ipTypes
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.dbName = dbName;
        this.instanceConnectionName = instanceConnectionName;
        this.ipTypes = ipTypes;
    }

    @GetMapping
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "smart-locker-backend",
                "databaseBackend", "Google Cloud SQL (MySQL 8.0)",
                "currency", "INR",
                "timestamp", Instant.now().toString()
        );
    }

    @GetMapping("/db")
    public ResponseEntity<Map<String, Object>> databaseHealth() {
        Map<String, Object> report = new LinkedHashMap<>(
                DatabaseConnectionVerifier.verifyDatabase(jdbcTemplate, dbName, instanceConnectionName, ipTypes)
        );
        report.put("timestamp", Instant.now().toString());
        boolean healthy = Boolean.TRUE.equals(report.get("connected"))
                && Boolean.TRUE.equals(report.get("allTablesAccessible"));
        return ResponseEntity
                .status(healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
                .body(report);
    }
}
