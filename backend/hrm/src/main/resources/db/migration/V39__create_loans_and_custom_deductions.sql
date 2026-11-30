-- ============================================================
-- V39: Employee Loans & Custom Deductions
-- ============================================================

-- 1. Loans & Advances
CREATE TABLE employee_loans (
                                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                employee_id BIGINT NOT NULL,
                                loan_type VARCHAR(20) NOT NULL, -- 'LOAN' or 'ADVANCE'
                                total_amount DECIMAL(12,2) NOT NULL,
                                remaining_amount DECIMAL(12,2) NOT NULL,
                                monthly_installment DECIMAL(12,2) NOT NULL,
                                start_date DATE NOT NULL,
                                status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, COMPLETED, CANCELLED
                                notes VARCHAR(500),
                                is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                created_by VARCHAR(100),
                                updated_by VARCHAR(100),
                                CONSTRAINT fk_loan_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 2. Custom Deductions (Ad-hoc)
CREATE TABLE custom_deductions (
                                   id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                   employee_id BIGINT NOT NULL,
                                   reason VARCHAR(255) NOT NULL,
                                   amount DECIMAL(12,2) NOT NULL,
                                   target_month INT NOT NULL,
                                   target_year INT NOT NULL,
                                   status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPLIED
                                   is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                   updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                   created_by VARCHAR(100),
                                   updated_by VARCHAR(100),
                                   CONSTRAINT fk_custom_ded_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 3. Update Payslips table to include new deduction types
ALTER TABLE payslips
    ADD COLUMN loan_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN custom_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN custom_deduction_notes VARCHAR(500);