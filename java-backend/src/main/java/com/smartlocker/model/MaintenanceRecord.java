package com.smartlocker.model;

import com.smartlocker.model.enums.MaintenanceStatus;
import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "maintenance_records")
public class MaintenanceRecord {

    @Id
    @Column(name = "maintenance_id", length = 32, nullable = false)
    private String maintenanceId;

    @Column(name = "locker_id", nullable = false, length = 32)
    private String lockerId;

    @Column(name = "issue_description", nullable = false, length = 600)
    private String issueDescription;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "completion_date")
    private LocalDate completionDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private MaintenanceStatus status;

    public MaintenanceRecord() {
    }

    public MaintenanceRecord(String maintenanceId, String lockerId, String issueDescription,
                             LocalDate startDate, LocalDate completionDate, MaintenanceStatus status) {
        this.maintenanceId = maintenanceId;
        this.lockerId = lockerId;
        this.issueDescription = issueDescription;
        this.startDate = startDate;
        this.completionDate = completionDate;
        this.status = status;
    }

    public String getMaintenanceId() { return maintenanceId; }
    public void setMaintenanceId(String maintenanceId) { this.maintenanceId = maintenanceId; }

    public String getLockerId() { return lockerId; }
    public void setLockerId(String lockerId) { this.lockerId = lockerId; }

    public String getIssueDescription() { return issueDescription; }
    public void setIssueDescription(String issueDescription) { this.issueDescription = issueDescription; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getCompletionDate() { return completionDate; }
    public void setCompletionDate(LocalDate completionDate) { this.completionDate = completionDate; }

    public MaintenanceStatus getStatus() { return status; }
    public void setStatus(MaintenanceStatus status) { this.status = status; }
}
