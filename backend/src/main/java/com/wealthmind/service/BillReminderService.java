package com.wealthmind.service;

import com.wealthmind.entity.BillReminder;
import com.wealthmind.entity.Notification;
import com.wealthmind.entity.User;
import com.wealthmind.repository.BillReminderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BillReminderService {

    private final BillReminderRepository reminderRepository;
    private final NotificationService notificationService;

    public List<Map<String, Object>> getReminders(User user) {
        return reminderRepository.findByUserOrderByDueDateAsc(user)
            .stream().map(this::toMap).collect(Collectors.toList());
    }

    public List<Map<String, Object>> getUpcoming(User user, int days) {
        LocalDate from = LocalDate.now();
        LocalDate to = from.plusDays(days);
        return reminderRepository.findUpcoming(user, from, to)
            .stream().map(this::toMap).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> createReminder(User user, String title, BigDecimal amount,
                                               LocalDate dueDate, String frequency, String category, String notes) {
        BillReminder reminder = BillReminder.builder()
            .user(user)
            .title(title)
            .amount(amount)
            .dueDate(dueDate)
            .frequency(BillReminder.Frequency.valueOf(frequency != null ? frequency.toUpperCase() : "MONTHLY"))
            .category(category != null ? category : "Bills")
            .isPaid(false)
            .notes(notes)
            .build();
        return toMap(reminderRepository.save(reminder));
    }

    @Transactional
    public Map<String, Object> markPaid(User user, Long id) {
        BillReminder reminder = findOwned(user, id);
        reminder.setIsPaid(true);

        // If recurring, create next occurrence
        if (reminder.getFrequency() != BillReminder.Frequency.ONCE) {
            LocalDate next = nextDueDate(reminder.getDueDate(), reminder.getFrequency());
            BillReminder nextReminder = BillReminder.builder()
                .user(user)
                .title(reminder.getTitle())
                .amount(reminder.getAmount())
                .dueDate(next)
                .frequency(reminder.getFrequency())
                .category(reminder.getCategory())
                .isPaid(false)
                .notes(reminder.getNotes())
                .build();
            reminderRepository.save(nextReminder);
        }
        return toMap(reminderRepository.save(reminder));
    }

    @Transactional
    public void deleteReminder(User user, Long id) {
        BillReminder reminder = findOwned(user, id);
        reminderRepository.delete(reminder);
    }

    private LocalDate nextDueDate(LocalDate current, BillReminder.Frequency freq) {
        return switch (freq) {
            case MONTHLY -> current.plusMonths(1);
            case QUARTERLY -> current.plusMonths(3);
            case YEARLY -> current.plusYears(1);
            default -> current;
        };
    }

    private BillReminder findOwned(User user, Long id) {
        return reminderRepository.findById(id)
            .filter(r -> r.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Bill reminder not found"));
    }

    private Map<String, Object> toMap(BillReminder r) {
        long daysUntil = ChronoUnit.DAYS.between(LocalDate.now(), r.getDueDate());
        String urgency = daysUntil < 0 ? "OVERDUE" : daysUntil <= 3 ? "URGENT" : daysUntil <= 7 ? "SOON" : "OK";

        Map<String, Object> map = new HashMap<>();
        map.put("id", r.getId());
        map.put("title", r.getTitle());
        map.put("amount", r.getAmount());
        map.put("dueDate", r.getDueDate());
        map.put("frequency", r.getFrequency());
        map.put("category", r.getCategory());
        map.put("isPaid", r.getIsPaid());
        map.put("notes", r.getNotes());
        map.put("daysUntilDue", daysUntil);
        map.put("urgency", urgency);
        return map;
    }
}
