-- ============================================================
-- V37: Payroll Runs (monthly batches)
-- ============================================================
CREATE TABLE payroll_runs (
                              id BIGINT AUTO_INCREMENT PRIMARY KEY,
                              company_id BIGINT NOT NULL,
                              period_year INT NOT NULL,
                              period_month INT NOT NULL,
                              status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
                              total_gross DECIMAL(14,2) NOT NULL DEFAULT 0,
                              total_deductions DECIMAL(14,2) NOT NULL DEFAULT 0,
                              total_net DECIMAL(14,2) NOT NULL DEFAULT 0,
                              total_employees INT NOT NULL DEFAULT 0,
                              generated_by VARCHAR(100),
                              generated_at DATETIME,
                              approved_by VARCHAR(100),
                              approved_at DATETIME,
                              notes VARCHAR(500),
                              is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                              created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                              updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                              created_by VARCHAR(100),
                              updated_by VARCHAR(100),
                              CONSTRAINT fk_pr_company FOREIGN KEY (company_id) REFERENCES companies(id),
                              CONSTRAINT uk_pr_company_period UNIQUE (company_id, period_year, period_month)
);