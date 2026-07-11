package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.SavingsGoalService;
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
@RequestMapping("/api/goals")
@RequiredArgsConstructor
public class SavingsGoalController {

    private final SavingsGoalService goalService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getGoals(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(goalService.getGoals(user));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createGoal(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(goalService.createGoal(
            user,
            body.get("title").toString(),
            new BigDecimal(body.get("targetAmount").toString()),
            body.get("targetDate") != null ? LocalDate.parse(body.get("targetDate").toString()) : null,
            body.getOrDefault("category", "General").toString()
        ));
    }

    @PostMapping("/{id}/contribute")
    public ResponseEntity<Map<String, Object>> contribute(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(goalService.contribute(user, id, new BigDecimal(body.get("amount").toString())));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateGoal(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(goalService.updateGoal(user, id, body));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGoal(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        goalService.deleteGoal(user, id);
        return ResponseEntity.noContent().build();
    }
}
