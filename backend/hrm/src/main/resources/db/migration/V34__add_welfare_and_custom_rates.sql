-- ============================================================
-- V34: Add Welfare + Editable Statutory Rates
-- ============================================================
ALTER TABLE employee_salary_structures
    ADD COLUMN welfare DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN epf_employee_rate DECIMAL(5,2) NOT NULL DEFAULT 8.00,
ADD COLUMN epf_employer_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00,
ADD COLUMN etf_employer_rate DECIMAL(5,2) NOT NULL DEFAULT 3.00;