package com.wealthmind.controller;

import com.wealthmind.entity.BankConsent;
import com.wealthmind.entity.User;
import com.wealthmind.repository.BankConsentRepository;
import com.wealthmind.service.SetuService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/setu")
@RequiredArgsConstructor
@Slf4j
public class SetuController {

    private final SetuService setuService;
    private final UserService userService;
    private final BankConsentRepository bankConsentRepository;

    /**
     * POST /api/setu/initiate-sync
     * Initiates the Setu AA consent flow and returns the redirect URL.
     * Requires JWT authentication.
     */
    @PostMapping("/initiate-sync")
    public ResponseEntity<Map<String, Object>> initiateSync(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        Map<String, Object> response = setuService.createConsentRequest(user);
        return ResponseEntity.ok(response);
    }

    /**
     * POST /api/setu/webhook
     * Public endpoint for Setu AA to notify consent status changes.
     * When consent becomes ACTIVE, asynchronously triggers transaction data fetch.
     */
    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> handleWebhook(
            @RequestBody Map<String, Object> payload) {
        try {
            String consentId = (String) payload.get("consentId");
            String status = (String) payload.get("status");

            log.info("Received Setu webhook: consentId={}, status={}", consentId, status);

            if ("ACTIVE".equalsIgnoreCase(status) && consentId != null) {
                // Trigger async data fetch
                fetchTransactionsAsync(consentId);
            }

            return ResponseEntity.ok(Map.of("status", "received"));
        } catch (Exception e) {
            log.error("Error processing Setu webhook", e);
            return ResponseEntity.ok(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    /**
     * Asynchronously fetches transactions when consent becomes active.
     * This prevents blocking the webhook response.
     */
    @Async
    public CompletableFuture<Void> fetchTransactionsAsync(String consentId) {
        try {
            setuService.fetchAndSaveTransactions(consentId);
            log.info("Successfully fetched transactions for consent: {}", consentId);
        } catch (Exception e) {
            log.error("Failed to fetch transactions for consent: {}", consentId, e);
        }
        return CompletableFuture.completedFuture(null);
    }

    /**
     * GET /api/setu/consents
     * Returns the user's consent history.
     * Requires JWT authentication.
     */
    @GetMapping("/consents")
    public ResponseEntity<List<Map<String, Object>>> getConsents(
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        List<BankConsent> consents = bankConsentRepository.findByUserOrderByCreatedAtDesc(user);
        
        List<Map<String, Object>> response = consents.stream()
            .map(c -> Map.of(
                "id", c.getId(),
                "consentId", c.getConsentId(),
                "status", c.getStatus().toString(),
                "createdAt", c.getCreatedAt().toString(),
                "consentExpiry", c.getConsentExpiry() != null ? c.getConsentExpiry().toString() : null
            ))
            .toList();
        
        return ResponseEntity.ok(response); 
    }
}
