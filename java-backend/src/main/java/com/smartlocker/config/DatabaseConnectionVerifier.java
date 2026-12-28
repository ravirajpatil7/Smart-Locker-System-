package com.smartlocker.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Verifies Google Cloud SQL (MySQL 8.0) connectivity with SELECT 1 and checks
 * that all six existing SmartLocker tables are accessible on startup without
 * modifying schema or records.
 */
@Component
@Order(1)
public class DatabaseConnectionVerifier implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConnectionVerifier.class);

    public static final String CONNECTION_METHOD = "Cloud SQL Java Connector";

    public static final List<String> REQUIRED_TABLES = List.of(
            "app_users",
            "lockers",
            "locker_rentals",
            "payments",
            "maintenance_records",
            "notifications"
    );

    private final JdbcTemplate jdbcTemplate;
    private final String dbName;
    private final String instanceConnectionName;
    private final String ipTypes;

    public DatabaseConnectionVerifier(
            JdbcTemplate jdbcTemplate,
            @Value("${DB_NAME:smartlocker}") String dbName,
            @Value("${INSTANCE_CONNECTION_NAME:}") String instanceConnectionName,
            @Value("${CLOUD_SQL_IP_TYPES:PUBLIC}") String ipTypes
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.dbName = dbName;
        this.instanceConnectionName = instanceConnectionName == null ? "" : instanceConnectionName.trim();
        this.ipTypes = (ipTypes == null || ipTypes.isBlank()) ? "PUBLIC" : ipTypes.trim();
    }

    @Override
    public void run(String... args) {
        Map<String, Object> report = verifyDatabase(jdbcTemplate, dbName, instanceConnectionName, ipTypes);
        if (Boolean.TRUE.equals(report.get("connected"))) {
            log.info("Google Cloud SQL connection verified (SELECT 1 succeeded) on instance '{}' database '{}'. Tables: {}",
                    instanceConnectionName, dbName, report.get("tables"));
            @SuppressWarnings("unchecked")
            List<String> missing = (List<String>) report.get("missingTables");
            if (missing != null && !missing.isEmpty()) {
                log.warn("Missing required tables in Cloud SQL database '{}': {}. Import java-backend/cloud_sql_schema_safe.sql safely.",
                        dbName, missing);
            }
        } else {
            log.error("Google Cloud SQL connection check failed for instance '{}' database '{}': {}",
                    instanceConnectionName.isBlank() ? "<unset>" : instanceConnectionName,
                    dbName,
                    report.get("message"));
        }
    }

    public static Map<String, Object> verifyDatabase(
            JdbcTemplate jdbcTemplate,
            String dbName,
            String instanceConnectionName,
            String ipTypes
    ) {
        Map<String, Object> result = new LinkedHashMap<>();
        String normalizedInstance = instanceConnectionName == null ? "" : instanceConnectionName.trim();
        String normalizedIpTypes = (ipTypes == null || ipTypes.isBlank()) ? "PUBLIC" : ipTypes.trim();

        result.put("connectionMethod", CONNECTION_METHOD);
        result.put("instanceConnectionName", normalizedInstance.isBlank() ? null : normalizedInstance);
        result.put("ipTypes", normalizedIpTypes);
        result.put("database", dbName);

        if (normalizedInstance.isBlank() || normalizedInstance.startsWith("your-project:")) {
            result.put("connected", false);
            result.put("allTablesAccessible", false);
            result.put("errorType", "ConfigurationMissing");
            result.put("message", "INSTANCE_CONNECTION_NAME is not configured. Set INSTANCE_CONNECTION_NAME, DB_NAME, DB_USER, DB_PASSWORD, and Google Cloud ADC credentials.");
            return result;
        }

        try {
            Integer selectOne = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            result.put("connected", Integer.valueOf(1).equals(selectOne));
            result.put("selectOne", selectOne);

            Map<String, Object> tableStatus = new LinkedHashMap<>();
            List<String> missingTables = new ArrayList<>();

            for (String table : REQUIRED_TABLES) {
                Integer exists = jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ? AND table_name = ?",
                        Integer.class,
                        dbName,
                        table
                );
                if (exists != null && exists > 0) {
                    // Table name comes strictly from the hardcoded REQUIRED_TABLES allowlist.
                    Long count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM `" + table + "`", Long.class);
                    tableStatus.put(table, Map.of("accessible", true, "rowCount", count != null ? count : 0L));
                } else {
                    tableStatus.put(table, Map.of("accessible", false, "rowCount", 0L));
                    missingTables.add(table);
                }
            }

            result.put("tables", tableStatus);
            result.put("missingTables", missingTables);
            result.put("allTablesAccessible", missingTables.isEmpty());
        } catch (Exception ex) {
            Throwable root = ex;
            while (root.getCause() != null && root.getCause() != root) {
                root = root.getCause();
            }
            log.error("Cloud SQL verification error ({}): {}", root.getClass().getSimpleName(), root.getMessage());
            result.put("connected", false);
            result.put("allTablesAccessible", false);
            result.put("errorType", root.getClass().getSimpleName());
            result.put("message", "Unable to reach Google Cloud SQL (MySQL) or query tables. Verify INSTANCE_CONNECTION_NAME, DB_USER, DB_PASSWORD, Cloud SQL Admin API, and Application Default Credentials.");
        }
        return result;
    }
}
