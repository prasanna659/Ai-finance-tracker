package com.wealthmind.service;

import com.wealthmind.entity.Notification;
import com.wealthmind.entity.User;
import com.wealthmind.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public List<Map<String, Object>> getAll(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user)
            .stream().map(this::toMap).collect(Collectors.toList());
    }

    public long getUnreadCount(User user) {
        return notificationRepository.countByUserAndIsReadFalse(user);
    }

    @Transactional
    public void create(User user, String title, String message, Notification.Type type) {
        notificationRepository.save(Notification.builder()
            .user(user)
            .title(title)
            .message(message)
            .type(type)
            .isRead(false)
            .build());
    }

    @Transactional
    public void markRead(User user, Long id) {
        notificationRepository.findById(id)
            .filter(n -> n.getUser().getId().equals(user.getId()))
            .ifPresent(n -> {
                n.setIsRead(true);
                notificationRepository.save(n);
            });
    }

    @Transactional
    public void markAllRead(User user) {
        notificationRepository.markAllReadForUser(user);
    }

    @Transactional
    public void delete(User user, Long id) {
        notificationRepository.findById(id)
            .filter(n -> n.getUser().getId().equals(user.getId()))
            .ifPresent(notificationRepository::delete);
    }

    private Map<String, Object> toMap(Notification n) {
        return Map.of(
            "id", n.getId(),
            "title", n.getTitle(),
            "message", n.getMessage(),
            "type", n.getType(),
            "isRead", n.getIsRead(),
            "createdAt", n.getCreatedAt().toString()
        );
    }
}
