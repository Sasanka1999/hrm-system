-- Add salary_type column with default 'MONTHLY' for existing employees
ALTER TABLE employees
    ADD COLUMN salary_type VARCHAR(20) NOT NULL DEFAULT 'MONTHLY';

-- Add daily_rate column (can be null if the employee is monthly paid)
ALTER TABLE employees
    ADD COLUMN daily_rate DECIMAL(10, 2);