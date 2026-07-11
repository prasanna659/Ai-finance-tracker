package com.wealthmind.repository;

import com.wealthmind.entity.Investment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface InvestmentRepository extends JpaRepository<Investment, Long> {
    
    List<Investment> findByUserIdOrderByBuyDateDesc(Long userId);
    
    List<Investment> findByUserIdAndType(Long userId, Investment.InvestmentType type);
    
    Optional<Investment> findByIdAndUserId(Long id, Long userId);
    
    void deleteByUserId(Long userId);
}
