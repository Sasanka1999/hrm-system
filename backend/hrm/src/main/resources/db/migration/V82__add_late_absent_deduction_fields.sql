-- 1. Company Payroll Settings එකට අලුත් Late/Absent Settings ටික දැමීම
ALTER TABLE company_payroll_settings
    ADD COLUMN absent_divisor DECIMAL(5,2) NOT NULL DEFAULT 30.00,
ADD COLUMN late_free_days_per_month INT NOT NULL DEFAULT 3,
ADD COLUMN late_deduction_type VARCHAR(20) NOT NULL DEFAULT 'FIXED',
ADD COLUMN late_fixed_amount DECIMAL(12,2) NOT NULL DEFAULT 500.00;

-- 2. Payroll Runs එකට Admin Toggles ටික දැමීම
ALTER TABLE payroll_runs
    ADD COLUMN apply_late_deductions BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN apply_absent_deductions BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN apply_oof_deductions BOOLEAN NOT NULL DEFAULT TRUE;

-- 3. Payslips එකට අලුත් Deductions ටික දැමීම
ALTER TABLE payslips
    ADD COLUMN late_deduction DECIMAL(12,2) NOT NULL DEFAULT 0.00,
ADD COLUMN absent_deduction DECIMAL(12,2) NOT NULL DEFAULT 0.00,
ADD COLUMN oof_deduction DECIMAL(12,2) NOT NULL DEFAULT 0.00;