-- ============================================================
-- V43: Add OT Grace Period to Company Settings
-- ============================================================
ALTER TABLE company_payroll_settings
    ADD COLUMN ot_grace_period_minutes INT NOT NULL DEFAULT 20;