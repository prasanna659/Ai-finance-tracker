package com.wealthmind.repository;

import com.wealthmind.entity.Account;
import com.wealthmind.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AccountRepository extends JpaRepository<Account, Long> {
    List<Account> findByUserOrderByTypeAscNameAsc(User user);
}
