package com.wealthmind.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wealthmind.entity.NetWorthSnapshot;
import com.wealthmind.entity.User;
import com.wealthmind.repository.NetWorthSnapshotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NetWorthService {

    private final NetWorthSnapshotRepository snapshotRepository;
    private final ObjectMapper objectMapper;

    public List<Map<String, Object>> getHistory(User user) {
        return snapshotRepository.findByUserOrderByDateDesc(user)
            .stream().map(s -> Map.<String, Object>of(
                "id", s.getId(),
                "date", s.getDate(),
                "totalAssets", s.getTotalAssets(),
                "totalLiabilities", s.getTotalLiabilities(),
                "netWorth", s.getTotalAssets().subtract(s.getTotalLiabilities())
            )).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> saveSnapshot(User user, Map<String, Object> assets, Map<String, Object> liabilities) {
        try {
            BigDecimal totalAssets = assets.values().stream()
                .map(v -> new BigDecimal(v.toString()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal totalLiabilities = liabilities.values().stream()
                .map(v -> new BigDecimal(v.toString()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

            NetWorthSnapshot snapshot = NetWorthSnapshot.builder()
                .user(user)
                .assetsJson(objectMapper.writeValueAsString(assets))
                .liabilitiesJson(objectMapper.writeValueAsString(liabilities))
                .totalAssets(totalAssets)
                .totalLiabilities(totalLiabilities)
                .date(LocalDate.now())
                .build();
            snapshotRepository.save(snapshot);

            return Map.of(
                "totalAssets", totalAssets,
                "totalLiabilities", totalLiabilities,
                "netWorth", totalAssets.subtract(totalLiabilities)
            );
        } catch (Exception e) {
            throw new RuntimeException("Failed to save net worth snapshot", e);
        }
    }
}
