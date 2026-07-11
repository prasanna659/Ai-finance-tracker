CREATE TABLE financial_scenarios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    scenario_name VARCHAR(255) NOT NULL,
    monthly_savings DECIMAL(15,2) NOT NULL DEFAULT 0,
    monthly_dining_spend DECIMAL(15,2) NOT NULL DEFAULT 0,
    sip_amount DECIMAL(15,2) NOT NULL DEFAULT 0,
    expected_return_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00,
    inflation_rate DECIMAL(5,2) NOT NULL DEFAULT 6.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_financial_scenarios_user ON financial_scenarios(user_id);
