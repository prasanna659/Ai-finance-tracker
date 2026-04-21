package com.wealthmind.controller;

import com.wealthmind.dto.ChatRequest;
import com.wealthmind.dto.ChatResponse;
import com.wealthmind.dto.WhatIfRequest;
import com.wealthmind.entity.User;
import com.wealthmind.service.AiService;
import com.wealthmind.service.InsightService;
import com.wealthmind.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;
    private final InsightService insightService;
    private final UserService userService;

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> chat(
        @AuthenticationPrincipal UserDetails userDetails,
        @Valid @RequestBody ChatRequest request) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        String context = insightService.buildSpendingContext(user);
        String response = aiService.chat(user, request.getMessage(), context);
        int remaining = aiService.getRemainingCalls(user);

        // Extract structured data if present
        Object structuredData = null;
        String cleanResponse = response;
        if (response.contains("<data>") && response.contains("</data>")) {
            int start = response.indexOf("<data>") + 6;
            int end = response.indexOf("</data>");
            String dataStr = response.substring(start, end).trim();
            cleanResponse = response.substring(0, response.indexOf("<data>")).trim();
            try {
                structuredData = new com.fasterxml.jackson.databind.ObjectMapper().readValue(dataStr, Map.class);
            } catch (Exception ignored) {}
        }

        return ResponseEntity.ok(ChatResponse.builder()
            .message(cleanResponse)
            .structuredData(structuredData)
            .remainingCalls(remaining)
            .build());
    }

    @GetMapping("/nudges")
    public ResponseEntity<List<Map<String, Object>>> getNudges(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        String context = insightService.buildSpendingContext(user);
        return ResponseEntity.ok(aiService.generateNudges(user, context));
    }

    @PostMapping("/whatif")
    public ResponseEntity<Map<String, Object>> whatIf(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody WhatIfRequest request) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(aiService.whatIfSimulation(
            user,
            request.getCategory(),
            request.getCurrentSpend().doubleValue(),
            request.getTargetSpend().doubleValue(),
            request.getInvestmentReturnPercent()
        ));
    }

    @GetMapping("/quota")
    public ResponseEntity<Map<String, Object>> getQuota(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(Map.of(
            "remaining", aiService.getRemainingCalls(user),
            "total", 20
        ));
    }
}
