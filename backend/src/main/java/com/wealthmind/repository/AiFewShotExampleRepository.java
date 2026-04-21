package com.wealthmind.repository;

import com.wealthmind.entity.AiFewShotExample;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AiFewShotExampleRepository extends JpaRepository<AiFewShotExample, Long> {
    List<AiFewShotExample> findByUserOrderByCreatedAtDesc(User user);
    Optional<AiFewShotExample> findByUserAndMerchant(User user, String merchant);
}
