package com.wealthmind.controller;

import com.wealthmind.dto.AccountDto;
import com.wealthmind.entity.Account;
import com.wealthmind.entity.User;
import com.wealthmind.repository.AccountRepository;
import com.wealthmind.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/accounts")
@RequiredArgsConstructor
public class AccountController {

    private final AccountRepository accountRepository;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<AccountDto>> getAccounts(
        @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(
            accountRepository.findByUserOrderByTypeAscNameAsc(user)
                .stream().map(AccountDto::from).collect(Collectors.toList())
        );
    }

    @PostMapping
    public ResponseEntity<AccountDto> createAccount(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        Account account = Account.builder()
            .user(user)
            .type(Account.Type.valueOf(body.get("type").toString().toUpperCase()))
            .name(body.get("name").toString())
            .institution(body.getOrDefault("institution", "").toString())
            .balance(new BigDecimal(body.getOrDefault("balance", "0").toString()))
            .accountNumber(body.getOrDefault("accountNumber", "").toString())
            .build();
        return ResponseEntity.ok(AccountDto.from(accountRepository.save(account)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AccountDto> updateAccount(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id,
        @RequestBody Map<String, Object> body) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        Account account = accountRepository.findById(id)
            .filter(a -> a.getUser().getId().equals(user.getId()))
            .orElseThrow(() -> new IllegalArgumentException("Account not found"));
        if (body.containsKey("balance")) account.setBalance(new BigDecimal(body.get("balance").toString()));
        if (body.containsKey("name")) account.setName(body.get("name").toString());
        return ResponseEntity.ok(AccountDto.from(accountRepository.save(account)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAccount(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long id) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        accountRepository.findById(id)
            .filter(a -> a.getUser().getId().equals(user.getId()))
            .ifPresent(accountRepository::delete);
        return ResponseEntity.noContent().build();
    }
}
