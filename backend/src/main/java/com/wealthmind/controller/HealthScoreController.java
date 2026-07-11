package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.HealthScoreService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/health-score")
@RequiredArgsConstructor
public class HealthScoreController {

    private final HealthScoreService healthScoreService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getLatest(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(healthScoreService.getLatest(user));
    }

    @PostMapping("/refresh")
    public ResponseEntity<Map<String, Object>> refresh(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(healthScoreService.computeAndSave(user));
    }

    @GetMapping("/history")
    public ResponseEntity<List<Map<String, Object>>> getHistory(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(healthScoreService.getHistory(user));
    }
}
