package com.smartlocker.model;

import com.smartlocker.model.enums.NotificationCategory;
import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "notifications")
public class AppNotification {

    @Id
    @Column(name = "notification_id", length = 40, nullable = false)
    private String notificationId;

    /** User ID (e.g. USR-001) or "ADMIN". */
    @Column(name = "recipient_id", nullable = false, length = 32)
    private String recipientId;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 600)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private NotificationCategory category;

    @Column(name = "created_at", nullable = false)
    private LocalDate createdAt;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    public AppNotification() {
    }

    public AppNotification(String notificationId, String recipientId, String title, String message,
                           NotificationCategory category, LocalDate createdAt, boolean read) {
        this.notificationId = notificationId;
        this.recipientId = recipientId;
        this.title = title;
        this.message = message;
        this.category = category;
        this.createdAt = createdAt;
        this.read = read;
    }

    public String getNotificationId() { return notificationId; }
    public void setNotificationId(String notificationId) { this.notificationId = notificationId; }

    public String getRecipientId() { return recipientId; }
    public void setRecipientId(String recipientId) { this.recipientId = recipientId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public NotificationCategory getCategory() { return category; }
    public void setCategory(NotificationCategory category) { this.category = category; }

    public LocalDate getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDate createdAt) { this.createdAt = createdAt; }

    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
}
