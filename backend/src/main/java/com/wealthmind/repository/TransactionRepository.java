package com.wealthmind.repository;

import com.wealthmind.entity.Transaction;
import com.wealthmind.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Page<Transaction> findByUserOrderByDateDesc(User user, Pageable pageable);

    List<Transaction> findByUserAndDateBetweenOrderByDateDesc(User user, LocalDate from, LocalDate to);

    @Query("SELECT t FROM Transaction t WHERE t.user = :user AND t.date BETWEEN :from AND :to AND (:category IS NULL OR t.category = :category) ORDER BY t.date DESC")
    List<Transaction> findByUserAndFilters(@Param("user") User user,
                                           @Param("from") LocalDate from,
                                           @Param("to") LocalDate to,
                                           @Param("category") String category);

    @Query("SELECT t.category, SUM(t.amount) FROM Transaction t WHERE t.user = :user AND t.date BETWEEN :from AND :to AND t.type = 'DEBIT' AND t.category IS NOT NULL GROUP BY t.category ORDER BY SUM(t.amount) DESC")
    List<Object[]> findCategoryTotals(@Param("user") User user,
                                      @Param("from") LocalDate from,
                                      @Param("to") LocalDate to);

    @Query("SELECT FUNCTION('DATE_FORMAT', t.date, '%Y-%m'), SUM(t.amount) FROM Transaction t WHERE t.user = :user AND t.type = 'DEBIT' AND t.date BETWEEN :from AND :to GROUP BY FUNCTION('DATE_FORMAT', t.date, '%Y-%m') ORDER BY FUNCTION('DATE_FORMAT', t.date, '%Y-%m')")
    List<Object[]> findMonthlyTotals(@Param("user") User user,
                                     @Param("from") LocalDate from,
                                     @Param("to") LocalDate to);

    List<Transaction> findByUserAndIsReviewedFalseOrderByDateDesc(User user);

    List<Transaction> findByUserAndIsAnomalyTrueOrderByDateDesc(User user);

    @Query("SELECT t FROM Transaction t WHERE t.user = :user AND t.merchant = :merchant ORDER BY t.date DESC")
    List<Transaction> findByUserAndMerchant(@Param("user") User user, @Param("merchant") String merchant);

    @Query("SELECT AVG(t.amount) FROM Transaction t WHERE t.user = :user AND t.merchant = :merchant AND t.type = 'DEBIT'")
    BigDecimal findAvgAmountByUserAndMerchant(@Param("user") User user, @Param("merchant") String merchant);

    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.user = :user AND t.category = :category AND t.date BETWEEN :from AND :to AND t.type = 'DEBIT'")
    BigDecimal findTotalByUserCategoryAndDateRange(@Param("user") User user,
                                                   @Param("category") String category,
                                                   @Param("from") LocalDate from,
                                                   @Param("to") LocalDate to);

    long countByUser(User user);
}
