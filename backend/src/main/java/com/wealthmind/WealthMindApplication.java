package com.wealthmind;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class WealthMindApplication {
    public static void main(String[] args) {
        SpringApplication.run(WealthMindApplication.class, args);
    }
}
