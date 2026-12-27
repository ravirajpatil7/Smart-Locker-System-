package com.smartlocker.controller;

import com.smartlocker.dto.Dtos.ApiMessage;
import com.smartlocker.model.AppNotification;
import com.smartlocker.security.UserPrincipal;
import com.smartlocker.service.NotificationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<AppNotification> list(@AuthenticationPrincipal UserPrincipal principal) {
        String recipientId = principal.isAdmin() ? "ADMIN" : principal.userId();
        return notificationService.getForRecipient(recipientId);
    }

    @PostMapping("/{notificationId}/read")
    public AppNotification markRead(
            @PathVariable String notificationId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return notificationService.markRead(notificationId, principal.userId(), principal.isAdmin());
    }

    @PostMapping("/read-all")
    public ApiMessage markAllRead(@AuthenticationPrincipal UserPrincipal principal) {
        String recipientId = principal.isAdmin() ? "ADMIN" : principal.userId();
        notificationService.markAllRead(recipientId);
        return new ApiMessage(true, "All notifications marked as read.");
    }
}
