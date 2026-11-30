-- ============================================================
-- V38: Payslips (individual employee payslips per payroll run)
-- ============================================================
CREATE TABLE payslips (
                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          payroll_run_id BIGINT NOT NULL,
                          employee_id BIGINT NOT NULL,
                          emp_no VARCHAR(30) NOT NULL,
                          employee_name VARCHAR(200) NOT NULL,
                          designation VARCHAR(100),
                          department VARCHAR(100),

    -- Earnings snapshot
                          basic_salary DECIMAL(12,2) NOT NULL,
                          hra DECIMAL(12,2) NOT NULL DEFAULT 0,
                          transport_allowance DECIMAL(12,2) NOT NULL DEFAULT 0,
                          other_allowances DECIMAL(12,2) NOT NULL DEFAULT 0,
                          gross_salary DECIMAL(12,2) NOT NULL,

    -- Deductions
                          epf_employee DECIMAL(12,2) NOT NULL DEFAULT 0,
                          welfare_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
                          total_deductions DECIMAL(12,2) NOT NULL DEFAULT 0,

    -- Net
                          net_pay DECIMAL(12,2) NOT NULL,

    -- Employer contributions (for CTC info on payslip)
                          epf_employer DECIMAL(12,2) NOT NULL DEFAULT 0,
                          etf_employer DECIMAL(12,2) NOT NULL DEFAULT 0,
                          welfare_employer DECIMAL(12,2) NOT NULL DEFAULT 0,
                          cost_to_company DECIMAL(12,2) NOT NULL DEFAULT 0,

    -- Rate snapshot (for audit)
                          epf_employee_rate DECIMAL(5,2) NOT NULL,
                          epf_employer_rate DECIMAL(5,2) NOT NULL,
                          etf_employer_rate DECIMAL(5,2) NOT NULL,

    -- Payment
                          paid BOOLEAN NOT NULL DEFAULT FALSE,
                          paid_at DATETIME,
                          payment_method VARCHAR(50),
                          payment_reference VARCHAR(100),

                          is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                          created_by VARCHAR(100),
                          updated_by VARCHAR(100),
                          CONSTRAINT fk_ps_run FOREIGN KEY (payroll_run_id) REFERENCES payroll_runs(id),
                          CONSTRAINT fk_ps_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
                          CONSTRAINT uk_ps_run_emp UNIQUE (payroll_run_id, employee_id)
);