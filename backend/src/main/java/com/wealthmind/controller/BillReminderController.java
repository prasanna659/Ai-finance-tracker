package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.BillReminderService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bills")
@RequiredArgsConstructor
public class BillReminderController {

    private final BillReminderService billService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getBills(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(billService.getReminders(user));
    }

    @GetMapping("/upcoming")
    public ResponseEntity<List<Map<String, Object>>> getUpcoming(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(defaultValue = "30") int days) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(billService.getUpcoming(user, days));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createBill(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(billService.createReminder(
            user,
            body.get("title").toString(),
            body.get("amount") != null ? new BigDecimal(body.get("amount").toString()) : null,
            LocalDate.parse(body.get("dueDate").toString()),
            body.getOrDefault("frequency", "MONTHLY").toString(),
            body.getOrDefault("category", "Bills").toString(),
            body.getOrDefault("notes", "").toString()
        ));
    }

    @PatchMapping("/{id}/paid")
    public ResponseEntity<Map<String, Object>> markPaid(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(billService.markPaid(user, id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBill(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        billService.deleteReminder(user, id);
        return ResponseEntity.noContent().build();
    }
}
