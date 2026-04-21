package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.SubscriptionService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subscriptions")
@RequiredArgsConstructor
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getSubscriptions(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(subscriptionService.getSubscriptions(user));
    }

    @GetMapping("/detect")
    public ResponseEntity<List<Map<String, Object>>> detectSubscriptions(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(subscriptionService.detectSubscriptions(user));
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(subscriptionService.getSubscriptionSummary(user));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Map<String, Object>> updateStatus(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, String> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(subscriptionService.updateStatus(user, id, body.get("status")));
    }
}
