package com.wealthmind.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wealthmind.entity.AiFewShotExample;
import com.wealthmind.entity.AiUsageLog;
import com.wealthmind.entity.User;
import com.wealthmind.repository.AiFewShotExampleRepository;
import com.wealthmind.repository.AiUsageLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiService {

    private final WebClient anthropicWebClient;
    private final AiUsageLogRepository aiUsageLogRepository;
    private final AiFewShotExampleRepository fewShotExampleRepository;
    private final ObjectMapper objectMapper;

    @Value("${anthropic.model}")
    private String model;

    @Value("${anthropic.max-tokens}")
    private int maxTokens;

    @Value("${anthropic.calls-per-user-per-day}")
    private int callsPerUserPerDay;

    private static final List<String> CATEGORIES = List.of(
        "Groceries", "Restaurants", "Transportation", "Entertainment",
        "Shopping", "Subscriptions", "EMI / Rent", "Income",
        "Healthcare", "Utilities", "Travel", "Education", "Other"
    );

    public boolean hasRemainingCalls(User user) {
        long used = aiUsageLogRepository.countByUserAndDate(user, LocalDate.now());
        return used < callsPerUserPerDay;
    }

    public int getRemainingCalls(User user) {
        long used = aiUsageLogRepository.countByUserAndDate(user, LocalDate.now());
        return (int) Math.max(0, callsPerUserPerDay - used);
    }

    @Transactional
    public Map<String, Object> categorizeTransaction(User user, String merchant) {
        // Check few-shot examples first
        Optional<AiFewShotExample> example = fewShotExampleRepository.findByUserAndMerchant(user, merchant.toLowerCase());
        if (example.isPresent()) {
            return Map.of("category", example.get().getCorrectCategory(), "confidence", 1.0, "source", "learned");
        }

        // Rule-based fallback
        String ruleCategory = ruleBasedCategory(merchant);
        if (ruleCategory != null) {
            return Map.of("category", ruleCategory, "confidence", 0.85, "source", "rules");
        }

        if (!hasRemainingCalls(user)) {
            return Map.of("category", "Other", "confidence", 0.5, "source", "fallback");
        }

        try {
            List<AiFewShotExample> examples = fewShotExampleRepository.findByUserOrderByCreatedAtDesc(user);
            String fewShotContext = examples.stream()
                .limit(10)
                .map(e -> "\"" + e.getMerchant() + "\" → " + e.getCorrectCategory())
                .collect(Collectors.joining("\n"));

            String prompt = String.format(
                "Categorize this merchant into exactly one category.\n" +
                "Categories: %s\n" +
                "%s\n" +
                "Merchant: \"%s\"\n" +
                "Respond with JSON only: {\"category\": \"...\", \"confidence\": 0.0-1.0}",
                String.join(", ", CATEGORIES),
                fewShotContext.isEmpty() ? "" : "User's past corrections:\n" + fewShotContext,
                merchant
            );

            String response = callClaude("You are a financial transaction categorizer. Respond only with valid JSON.", prompt);
            logUsage(user, "categorize", 200);

            JsonNode json = objectMapper.readTree(extractJson(response));
            return Map.of(
                "category", json.get("category").asText("Other"),
                "confidence", json.get("confidence").asDouble(0.7),
                "source", "ai"
            );
        } catch (Exception e) {
            log.error("AI categorization failed for merchant: {}", merchant, e);
            return Map.of("category", "Other", "confidence", 0.5, "source", "fallback");
        }
    }

    @Transactional
    public List<Map<String, Object>> categorizeBatch(User user, List<String> merchants) {
        return merchants.stream()
            .map(m -> {
                Map<String, Object> result = categorizeTransaction(user, m);
                result = new HashMap<>(result);
                result.put("merchant", m);
                return result;
            })
            .collect(Collectors.toList());
    }

    @Transactional
    public String chat(User user, String message, String spendingContext) {
        if (!hasRemainingCalls(user)) {
            return "You've reached your daily AI call limit. Please try again tomorrow.";
        }

        String systemPrompt = String.format(
            "You are WealthMind's smart AI financial coach. User's currency is INR (₹).\n" +
            "Today is %s. User's monthly income: ₹%s.\n" +
            "Spending context (last 3 months): %s\n\n" +
            "You can answer:\n" +
            "- Financial Q&A and general advice\n" +
            "- Spending analysis and pattern detection\n" +
            "- Budget advice and recommendations\n" +
            "- What-if simulations: 'What if I reduce dining by ₹X/month?'\n" +
            "- Long-term projections: savings over 6/12/24 months\n" +
            "- Savings recommendations personalized to their data\n\n" +
            "Rules:\n" +
            "- Always show numbers in INR (₹)\n" +
            "- For projections, show 3-month, 6-month, 12-month figures\n" +
            "- For what-if questions, compute the math and explain the impact\n" +
            "- Be specific, concise, and actionable\n" +
            "- If returning structured data wrap it in <data>{...}</data> tags",
            LocalDate.now(),
            user.getMonthlyIncome() != null ? user.getMonthlyIncome().toPlainString() : "unknown",
            spendingContext
        );

        try {
            String response = callClaude(systemPrompt, message);
            logUsage(user, "chat", 500);
            return response;
        } catch (Exception e) {
            log.error("Chat AI call failed", e);
            return "I'm having trouble connecting right now. Please try again in a moment.";
        }
    }

    @Transactional
    public List<Map<String, Object>> generateNudges(User user, String spendingContext) {
        if (!hasRemainingCalls(user)) {
            return getDefaultNudges();
        }

        String systemPrompt = "You are a financial nudge engine. Generate 3 short, actionable financial insights as JSON array.";
        String prompt = String.format(
            "Based on this spending data, generate 3 micro-insights as a JSON array.\n" +
            "Each item: {\"title\": \"...\", \"message\": \"...\", \"type\": \"warning|tip|milestone\"}\n" +
            "Spending context: %s\n" +
            "Respond with JSON array only.",
            spendingContext
        );

        try {
            String response = callClaude(systemPrompt, prompt);
            logUsage(user, "nudges", 300);
            JsonNode arr = objectMapper.readTree(extractJson(response));
            List<Map<String, Object>> nudges = new ArrayList<>();
            if (arr.isArray()) {
                for (JsonNode node : arr) {
                    nudges.add(Map.of(
                        "title", node.path("title").asText("Insight"),
                        "message", node.path("message").asText(""),
                        "type", node.path("type").asText("tip")
                    ));
                }
            }
            return nudges.isEmpty() ? getDefaultNudges() : nudges;
        } catch (Exception e) {
            log.error("Nudge generation failed", e);
            return getDefaultNudges();
        }
    }

    @Transactional
    public Map<String, Object> whatIfSimulation(User user, String category, double currentSpend,
                                                 double targetSpend, double returnPercent) {
        double monthlySaving = currentSpend - targetSpend;
        double saving3m = monthlySaving * 3;
        double saving6m = monthlySaving * 6;
        double saving12m = monthlySaving * 12;
        double invested6m = saving6m * (1 + returnPercent / 100 / 2);
        double invested12m = saving12m * (1 + returnPercent / 100);

        Map<String, Object> result = new HashMap<>();
        result.put("monthlySaving", monthlySaving);
        result.put("saving3Months", saving3m);
        result.put("saving6Months", saving6m);
        result.put("saving12Months", saving12m);
        result.put("invested6Months", invested6m);
        result.put("invested12Months", invested12m);
        result.put("monthsOfExpenses", currentSpend > 0 ? saving12m / currentSpend : 0);

        if (hasRemainingCalls(user)) {
            try {
                String prompt = String.format(
                    "User wants to reduce %s spending from ₹%.0f to ₹%.0f/month.\n" +
                    "Monthly saving: ₹%.0f. 6-month saving: ₹%.0f. 12-month saving: ₹%.0f.\n" +
                    "Give a 2-sentence motivational explanation and practical tip.",
                    category, currentSpend, targetSpend, monthlySaving, saving6m, saving12m
                );
                String explanation = callClaude("You are a financial coach. Be concise and motivating.", prompt);
                logUsage(user, "whatif", 200);
                result.put("aiExplanation", explanation);
            } catch (Exception e) {
                result.put("aiExplanation", String.format(
                    "Reducing %s by ₹%.0f/month saves ₹%.0f in a year!", category, monthlySaving, saving12m));
            }
        }

        return result;
    }

    private String callClaude(String systemPrompt, String userMessage) {
        Map<String, Object> body = Map.of(
            "model", model,
            "max_tokens", maxTokens,
            "system", systemPrompt,
            "messages", List.of(Map.of("role", "user", "content", userMessage))
        );

        try {
            Map<?, ?> response = anthropicWebClient.post()
                .uri("/v1/messages")
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Map.class)
                .block();

            if (response != null && response.containsKey("content")) {
                List<?> content = (List<?>) response.get("content");
                if (!content.isEmpty()) {
                    Map<?, ?> firstContent = (Map<?, ?>) content.get(0);
                    return (String) firstContent.get("text");
                }
            }
        } catch (Exception e) {
            log.error("Claude API call failed: {}", e.getMessage());
            throw e;
        }
        return "";
    }

    private void logUsage(User user, String callType, int tokens) {
        AiUsageLog log = AiUsageLog.builder()
            .user(user)
            .callType(callType)
            .date(LocalDate.now())
            .tokensUsed(tokens)
            .build();
        aiUsageLogRepository.save(log);
    }

    private String extractJson(String text) {
        if (text == null) return "{}";
        int start = text.indexOf('{');
        int arrStart = text.indexOf('[');
        if (arrStart >= 0 && (start < 0 || arrStart < start)) {
            int end = text.lastIndexOf(']');
            return end > arrStart ? text.substring(arrStart, end + 1) : "[]";
        }
        if (start >= 0) {
            int end = text.lastIndexOf('}');
            return end > start ? text.substring(start, end + 1) : "{}";
        }
        return text;
    }

    private String ruleBasedCategory(String merchant) {
        String m = merchant.toLowerCase();
        if (m.contains("swiggy") || m.contains("zomato") || m.contains("restaurant") || m.contains("cafe") || m.contains("food")) return "Restaurants";
        if (m.contains("uber") || m.contains("ola") || m.contains("rapido") || m.contains("metro") || m.contains("petrol") || m.contains("fuel")) return "Transportation";
        if (m.contains("netflix") || m.contains("spotify") || m.contains("amazon prime") || m.contains("hotstar") || m.contains("youtube premium")) return "Subscriptions";
        if (m.contains("amazon") || m.contains("flipkart") || m.contains("myntra") || m.contains("meesho")) return "Shopping";
        if (m.contains("bigbasket") || m.contains("blinkit") || m.contains("zepto") || m.contains("grofer") || m.contains("dmart")) return "Groceries";
        if (m.contains("emi") || m.contains("rent") || m.contains("loan") || m.contains("mortgage")) return "EMI / Rent";
        if (m.contains("salary") || m.contains("income") || m.contains("credit")) return "Income";
        if (m.contains("hospital") || m.contains("pharmacy") || m.contains("doctor") || m.contains("medical")) return "Healthcare";
        if (m.contains("electricity") || m.contains("water") || m.contains("gas") || m.contains("internet") || m.contains("broadband")) return "Utilities";
        if (m.contains("movie") || m.contains("pvr") || m.contains("inox") || m.contains("game")) return "Entertainment";
        return null;
    }

    private List<Map<String, Object>> getDefaultNudges() {
        return List.of(
            Map.of("title", "Track your spending", "message", "Upload your bank statement to get AI-powered insights.", "type", "tip"),
            Map.of("title", "Set a budget", "message", "Setting monthly budgets helps you stay on track.", "type", "tip"),
            Map.of("title", "Review subscriptions", "message", "Check if all your subscriptions are still being used.", "type", "warning")
        );
    }
}
