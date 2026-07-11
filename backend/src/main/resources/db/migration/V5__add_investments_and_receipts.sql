-- V5: Add Investment Tracker and Receipt Scanner features

-- Investment Portfolio
CREATE TABLE investments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type ENUM('STOCK','MUTUAL_FUND','ETF','CRYPTO','GOLD','FIXED_DEPOSIT','OTHER') NOT NULL,
    name VARCHAR(255) NOT NULL,
    symbol VARCHAR(50),
    quantity DECIMAL(15,4) NOT NULL,
    buy_price DECIMAL(15,2) NOT NULL,
    current_price DECIMAL(15,2),
    buy_date DATE NOT NULL,
    broker VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Receipt Scans
CREATE TABLE receipt_scans (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    extracted_merchant VARCHAR(255),
    extracted_amount DECIMAL(15,2),
    extracted_date DATE,
    extracted_category VARCHAR(100),
    extracted_tax DECIMAL(15,2),
    extracted_payment_method VARCHAR(100),
    raw_text TEXT,
    transaction_id BIGINT,
    scan_status ENUM('PENDING','PROCESSED','FAILED') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);

-- Indexes
CREATE INDEX idx_investments_user_type ON investments(user_id, type);
CREATE INDEX idx_receipt_scans_user_status ON receipt_scans(user_id, scan_status);
CREATE INDEX idx_receipt_scans_transaction ON receipt_scans(transaction_id);
