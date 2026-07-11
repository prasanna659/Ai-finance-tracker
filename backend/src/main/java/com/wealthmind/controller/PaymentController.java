package com.wealthmind.controller;

import com.wealthmind.entity.User;
import com.wealthmind.service.PaymentService;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final UserService userService;

    /**
     * POST /api/payments/create-order
     * Creates a Razorpay order for the given amount and purpose.
     */
    @PostMapping("/create-order")
    public ResponseEntity<Map<String, Object>> createOrder(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(paymentService.createOrder(
            user,
            new BigDecimal(body.get("amount").toString()),
            body.get("purpose").toString()
        ));
    }

    /**
     * POST /api/payments/verify
     * Verifies Razorpay signature and marks payment as PAID or FAILED.
     */
    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verify(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(paymentService.verifyAndComplete(
            user,
            body.get("orderId").toString(),
            body.get("paymentId").toString(),
            body.getOrDefault("signature", "").toString()
        ));
    }

    /**
     * GET /api/payments/history
     * Returns paginated payment history for the authenticated user.
     */
    @GetMapping("/history")
    public ResponseEntity<Page<Map<String, Object>>> getHistory(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(paymentService.getPaymentHistory(user, page, size));
    }
}
