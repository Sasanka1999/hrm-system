CREATE TABLE welfare_tiers (
                               id BIGINT AUTO_INCREMENT PRIMARY KEY,
                               settings_id BIGINT NOT NULL,
                               min_salary DECIMAL(12,2) NOT NULL,
                               max_salary DECIMAL(12,2) NULL,
                               employee_rate DECIMAL(5,2) NOT NULL,
                               employer_rate DECIMAL(5,2) NOT NULL,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                               updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                               created_by BIGINT NULL,
                               updated_by BIGINT NULL,
                               is_deleted BOOLEAN DEFAULT FALSE,
                               CONSTRAINT fk_welfare_settings FOREIGN KEY (settings_id) REFERENCES company_payroll_settings(id) ON DELETE CASCADE
);