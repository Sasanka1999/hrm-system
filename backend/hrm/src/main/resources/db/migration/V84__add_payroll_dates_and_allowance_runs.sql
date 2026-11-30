-- 1. CompanyPayrollSettings වලට අලුත් දින ටික
ALTER TABLE company_payroll_settings
    ADD COLUMN salary_payment_day INT NOT NULL DEFAULT 25,
    ADD COLUMN allowance_payment_day INT NOT NULL DEFAULT 1,
    ADD COLUMN attendance_cutoff_day INT NOT NULL DEFAULT 20,
    ADD COLUMN payroll_processing_day INT NOT NULL DEFAULT 23;

-- 2. PayrollRun එකට run_for_payment_day එකතු කිරීම (0 = Main Payroll)
ALTER TABLE payroll_runs ADD COLUMN run_for_payment_day INT NOT NULL DEFAULT 0;

-- 3. මුලින්ම අලුත් Unique Constraint එක හැදීම
ALTER TABLE payroll_runs ADD CONSTRAINT uk_pr_company_period_day UNIQUE (company_id, period_year, period_month, run_for_payment_day);

-- 4. දැන් පරණ Unique Constraint එක අයින් කිරීම (දැන් FK එක අලුත් එකට මාරු වෙලා නිසා මේකට අවුලක් නෑ)
ALTER TABLE payroll_runs DROP INDEX uk_pr_company_period;