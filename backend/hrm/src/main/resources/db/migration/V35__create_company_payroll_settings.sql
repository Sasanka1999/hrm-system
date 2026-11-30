-- ============================================================
-- V35: Company Payroll Settings (per-company rates)
-- ============================================================
CREATE TABLE company_payroll_settings (
                                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                          company_id BIGINT NOT NULL,
                                          epf_employee_rate DECIMAL(5,2) NOT NULL DEFAULT 8.00,
                                          epf_employer_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00,
                                          etf_employer_rate DECIMAL(5,2) NOT NULL DEFAULT 3.00,
                                          welfare_deduction DECIMAL(12,2) NOT NULL DEFAULT 0.00,
                                          welfare_employer_contribution DECIMAL(12,2) NOT NULL DEFAULT 0.00,
                                          is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                          created_by VARCHAR(100),
                                          updated_by VARCHAR(100),
                                          CONSTRAINT fk_payroll_settings_company FOREIGN KEY (company_id) REFERENCES companies(id),
                                          CONSTRAINT uk_payroll_settings_company UNIQUE (company_id)
);