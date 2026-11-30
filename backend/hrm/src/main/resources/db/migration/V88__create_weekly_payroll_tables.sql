-- 1. Create Weekly Payroll Run Table
CREATE TABLE weekly_payroll_runs (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     company_id BIGINT NOT NULL,
                                     start_date DATE NOT NULL,
                                     end_date DATE NOT NULL,
                                     status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
                                     total_gross_amount DECIMAL(12, 2) DEFAULT 0,
                                     total_net_amount DECIMAL(12, 2) DEFAULT 0,
                                     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                     updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                                     created_by VARCHAR(100),
                                     updated_by VARCHAR(100),
                                     is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                     CONSTRAINT fk_weekly_run_company FOREIGN KEY (company_id) REFERENCES companies(id)
);

-- 2. Create Weekly Payslip Table
CREATE TABLE weekly_payslips (
                                 id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                 weekly_run_id BIGINT NOT NULL,
                                 employee_id BIGINT NOT NULL,
                                 days_worked DECIMAL(5, 2) NOT NULL,
                                 daily_rate DECIMAL(10, 2) NOT NULL,
                                 basic_earning DECIMAL(12, 2) NOT NULL,
                                 ot_hours DECIMAL(5, 2) DEFAULT 0,
                                 ot_amount DECIMAL(12, 2) DEFAULT 0,
                                 transport_allowance DECIMAL(12, 2) DEFAULT 0,
                                 epf_deduction DECIMAL(12, 2) DEFAULT 0,
                                 net_salary DECIMAL(12, 2) NOT NULL,
                                 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                 updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                                 created_by VARCHAR(100),
                                 updated_by VARCHAR(100),
                                 is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                 CONSTRAINT fk_weekly_payslip_run FOREIGN KEY (weekly_run_id) REFERENCES weekly_payroll_runs(id),
                                 CONSTRAINT fk_weekly_payslip_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);