package com.wealthmind.dto;

import com.wealthmind.entity.Account;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class AccountDto {
    private Long id;
    private Account.Type type;
    private String name;
    private String institution;
    private BigDecimal balance;
    private String accountNumber;

    public static AccountDto from(Account a) {
        return AccountDto.builder()
            .id(a.getId())
            .type(a.getType())
            .name(a.getName())
            .institution(a.getInstitution())
            .balance(a.getBalance())
            .accountNumber(a.getAccountNumber())
            .build();
    }
}
