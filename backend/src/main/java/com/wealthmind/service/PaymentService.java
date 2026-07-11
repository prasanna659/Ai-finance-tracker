package com.wealthmind.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wealthmind.entity.Notification;
import com.wealthmind.entity.Payment;
import com.wealthmind.entity.User;
import com.wealthmind.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @Value("${razorpay.key-id:#{null}}")
    private String keyId;

    @Value("${razorpay.key-secret:#{null}}")
    private String keySecret;

    /**
     * Creates a Razorpay order and persists a CREATED payment record.
     * Falls back to a mock order when credentials are not configured.
     */
    @Transactional
    public Map<String, Object> createOrder(User user, BigDecimal amount, String purpose) {
        // Amount in paise (Razorpay expects smallest currency unit)
        long amountPaise = amount.multiply(BigDecimal.valueOf(100)).longValue();

        String orderId;
        if (keyId != null && !keyId.isBlank()) {
            orderId = callRazorpayCreateOrder(amountPaise, purpose);
        } else {
            // Mock order for demo/dev without credentials
            orderId = "order_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        }

        Payment payment = Payment.builder()
            .user(user)
            .razorpayOrderId(orderId)
            .amount(amount)
            .currency("INR")
            .purpose(purpose)
            .status(Payment.Status.CREATED)
            .build();
        paymentRepository.save(payment);

        return Map.of(
            "orderId", orderId,
            "amount", amountPaise,
            "currency", "INR",
            "purpose", purpose,
            "keyId", keyId != null ? keyId : "demo_key"
        );
    }

    /**
     * Verifies Razorpay webhook signature and marks payment as PAID or FAILED.
     */
    @Transactional
    public Map<String, Object> verifyAndComplete(User user, String orderId, String paymentId,
                                                   String signature) {
        Payment payment = paymentRepository.findByRazorpayOrderId(orderId)
            .filter(p -> p.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Payment order not found"));

        boolean valid = verifySignature(orderId, paymentId, signature);
        payment.setRazorpayPaymentId(paymentId);
        payment.setRazorpaySignature(signature);
        payment.setStatus(valid ? Payment.Status.PAID : Payment.Status.FAILED);
        paymentRepository.save(payment);

        if (valid) {
            notificationService.create(user,
                "Payment Successful",
                "Your payment of ₹" + payment.getAmount().toPlainString() + " for " + payment.getPurpose() + " was successful.",
                Notification.Type.PAYMENT_STATUS);
        } else {
            notificationService.create(user,
                "Payment Failed",
                "Payment for " + payment.getPurpose() + " could not be verified. Please contact support.",
                Notification.Type.PAYMENT_STATUS);
        }

        return Map.of(
            "success", valid,
            "status", payment.getStatus(),
            "paymentId", paymentId
        );
    }

    public Page<Map<String, Object>> getPaymentHistory(User user, int page, int size) {
        return paymentRepository.findByUserOrderByCreatedAtDesc(
            user, PageRequest.of(page, size, Sort.by("createdAt").descending())
        ).map(this::toMap);
    }

    // ── Razorpay helpers ─────────────────────────────────────────────────────

    private String callRazorpayCreateOrder(long amountPaise, String purpose) {
        try {
            WebClient client = WebClient.builder()
                .baseUrl("https://api.razorpay.com")
                .defaultHeaders(h -> {
                    String creds = keyId + ":" + keySecret;
                    h.set("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                        creds.getBytes(StandardCharsets.UTF_8)));
                    h.set("Content-Type", "application/json");
                })
                .build();

            Map<String, Object> body = Map.of(
                "amount", amountPaise,
                "currency", "INR",
                "receipt", "rcpt_" + System.currentTimeMillis(),
                "notes", Map.of("purpose", purpose)
            );

            Map<?, ?> response = client.post()
                .uri("/v1/orders")
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Map.class)
                .block();

            if (response != null && response.containsKey("id")) {
                return response.get("id").toString();
            }
        } catch (Exception e) {
            log.error("Razorpay order creation failed: {}", e.getMessage());
        }
        return "order_fallback_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }

    private boolean verifySignature(String orderId, String paymentId, String signature) {
        if (keySecret == null || keySecret.isBlank() || signature == null || signature.isBlank()) {
            // In demo mode, accept any signature
            return true;
        }
        try {
            String data = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) hex.append(String.format("%02x", b));
            return hex.toString().equals(signature);
        } catch (Exception e) {
            log.error("Signature verification failed", e);
            return false;
        }
    }

    private Map<String, Object> toMap(Payment p) {
        return Map.of(
            "id", p.getId(),
            "orderId", p.getRazorpayOrderId() != null ? p.getRazorpayOrderId() : "",
            "paymentId", p.getRazorpayPaymentId() != null ? p.getRazorpayPaymentId() : "",
            "amount", p.getAmount(),
            "currency", p.getCurrency(),
            "purpose", p.getPurpose(),
            "status", p.getStatus(),
            "createdAt", p.getCreatedAt().toString()
        );
    }
}
