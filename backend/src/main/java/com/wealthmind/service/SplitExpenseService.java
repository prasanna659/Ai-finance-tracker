package com.wealthmind.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wealthmind.entity.SplitExpense;
import com.wealthmind.entity.User;
import com.wealthmind.repository.SplitExpenseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SplitExpenseService {

    private final SplitExpenseRepository splitExpenseRepository;
    private final ObjectMapper objectMapper;

    public List<Map<String, Object>> getSplits(User user) {
        return splitExpenseRepository.findByUserOrderByDateDesc(user)
            .stream().map(s -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", s.getId());
                map.put("title", s.getTitle());
                map.put("totalAmount", s.getTotalAmount());
                map.put("date", s.getDate());
                try {
                    map.put("members", objectMapper.readValue(s.getMembersJson(), new TypeReference<List<Map<String, Object>>>() {}));
                } catch (Exception e) {
                    map.put("members", List.of());
                }
                return map;
            }).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> createSplit(User user, String title, BigDecimal totalAmount,
                                            List<Map<String, Object>> members) {
        try {
            SplitExpense split = SplitExpense.builder()
                .user(user)
                .title(title)
                .totalAmount(totalAmount)
                .membersJson(objectMapper.writeValueAsString(members))
                .date(LocalDate.now())
                .build();
            splitExpenseRepository.save(split);
            return Map.of("id", split.getId(), "title", title, "totalAmount", totalAmount);
        } catch (Exception e) {
            throw new RuntimeException("Failed to create split expense", e);
        }
    }

    public Map<String, Object> getSettlement(User user, Long splitId) {
        SplitExpense split = splitExpenseRepository.findById(splitId)
            .filter(s -> s.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Split not found"));

        try {
            List<Map<String, Object>> members = objectMapper.readValue(
                split.getMembersJson(), new TypeReference<>() {});

            BigDecimal perPerson = split.getTotalAmount()
                .divide(BigDecimal.valueOf(members.size()), 2, RoundingMode.HALF_UP);

            List<Map<String, Object>> settlements = members.stream().map(m -> {
                BigDecimal paid = new BigDecimal(m.getOrDefault("paid", "0").toString());
                BigDecimal owes = perPerson.subtract(paid);
                return Map.<String, Object>of(
                    "name", m.get("name"),
                    "paid", paid,
                    "owes", owes.max(BigDecimal.ZERO),
                    "receives", owes.negate().max(BigDecimal.ZERO)
                );
            }).collect(Collectors.toList());

            String summary = settlements.stream()
                .filter(s -> ((BigDecimal) s.get("owes")).compareTo(BigDecimal.ZERO) > 0)
                .map(s -> s.get("name") + " owes ₹" + s.get("owes"))
                .collect(Collectors.joining(", "));

            return Map.of(
                "title", split.getTitle(),
                "totalAmount", split.getTotalAmount(),
                "perPerson", perPerson,
                "settlements", settlements,
                "summary", summary
            );
        } catch (Exception e) {
            throw new RuntimeException("Failed to calculate settlement", e);
        }
    }
}
