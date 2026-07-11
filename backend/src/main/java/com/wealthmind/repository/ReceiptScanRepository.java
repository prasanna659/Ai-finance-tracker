package com.wealthmind.repository;

import com.wealthmind.entity.ReceiptScan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReceiptScanRepository extends JpaRepository<ReceiptScan, Long> {
    
    List<ReceiptScan> findByUserIdOrderByCreatedAtDesc(Long userId);
    
    List<ReceiptScan> findByUserIdAndScanStatus(Long userId, ReceiptScan.ScanStatus scanStatus);
    
    Optional<ReceiptScan> findByIdAndUserId(Long id, Long userId);
    
    void deleteByUserId(Long userId);
}
