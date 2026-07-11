-- V3: Refactor — remove mood_tag from transactions, drop split_expenses, drop financial_scenarios

-- Remove mood_tag column from transactions
ALTER TABLE transactions DROP COLUMN mood_tag;

-- Drop split_expenses table
DROP TABLE IF EXISTS split_expenses;

-- Drop financial_scenarios table (Future Self module removed)
DROP TABLE IF EXISTS financial_scenarios;
