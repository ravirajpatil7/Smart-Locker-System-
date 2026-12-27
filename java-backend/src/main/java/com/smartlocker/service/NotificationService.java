package com.smartlocker.service;

import com.smartlocker.exception.ApiException;
import com.smartlocker.model.AppNotification;
import com.smartlocker.model.enums.NotificationCategory;
import com.smartlocker.repository.AppNotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class NotificationService {

    private final AppNotificationRepository notificationRepository;

    public NotificationService(AppNotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public AppNotification notify(String recipientId, String title, String message, NotificationCategory category) {
        String id = "NTF-" + (System.currentTimeMillis() % 1000000) + "-" + ThreadLocalRandom.current().nextInt(10, 99);
        AppNotification notification = new AppNotification(
                id,
                recipientId,
                title,
                message,
                category,
                LocalDate.now(),
                false
        );
        return notificationRepository.save(notification);
    }

    public List<AppNotification> getForRecipient(String recipientId) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(recipientId);
    }

    @Transactional
    public AppNotification markRead(String notificationId, String recipientId, boolean isAdmin) {
        AppNotification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> ApiException.notFound("Notification not found."));
        String expected = isAdmin ? "ADMIN" : recipientId;
        if (!n.getRecipientId().equals(expected)) {
            throw ApiException.forbidden("You cannot modify this notification.");
        }
        n.setRead(true);
        return notificationRepository.save(n);
    }

    @Transactional
    public void markAllRead(String recipientId) {
        List<AppNotification> items = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(recipientId);
        for (AppNotification n : items) {
            n.setRead(true);
        }
        notificationRepository.saveAll(items);
    }
}
