package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.InsightService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/insights")
@RequiredArgsConstructor
public class InsightController {

    private final InsightService insightService;
    private final UserService userService;

    @GetMapping("/monthly")
    public ResponseEntity<Map<String, Object>> getMonthlySummary(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(required = false) String monthYear) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(insightService.getMonthlySummary(user, monthYear));
    }

    @GetMapping("/anomalies")
    public ResponseEntity<List<Map<String, Object>>> getAnomalies(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(insightService.getAnomalies(user));
    }

    @GetMapping("/patterns")
    public ResponseEntity<Map<String, Object>> getPatterns(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(insightService.getPatterns(user));
    }
}
