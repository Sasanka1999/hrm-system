-- ============================================================
-- V40: Add Overtime & PAYE Tax
-- ============================================================

-- 1. Company Settings: Add OT Multiplier
ALTER TABLE company_payroll_settings
    ADD COLUMN ot_multiplier DECIMAL(5,2) NOT NULL DEFAULT 1.50;

-- 2. Employee Salary Structure: Add OT Eligibility
ALTER TABLE employee_salary_structures
    ADD COLUMN ot_eligible BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Overtime Entries (Monthly Input)
CREATE TABLE overtime_entries (
                                  id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                  employee_id BIGINT NOT NULL,
                                  period_year INT NOT NULL,
                                  period_month INT NOT NULL,
                                  hours DECIMAL(6,2) NOT NULL DEFAULT 0,
                                  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                  created_by VARCHAR(100),
                                  updated_by VARCHAR(100),
                                  CONSTRAINT fk_ot_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 4. Payslips: Add OT Pay & PAYE Tax
ALTER TABLE payslips
    ADD COLUMN overtime_pay DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN paye_tax DECIMAL(12,2) NOT NULL DEFAULT 0;