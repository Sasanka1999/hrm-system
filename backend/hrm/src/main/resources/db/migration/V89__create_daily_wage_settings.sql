CREATE TABLE daily_wage_settings (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     company_id BIGINT NOT NULL UNIQUE,
                                     ot_multiplier DECIMAL(4, 2) NOT NULL DEFAULT 1.50,
                                     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                     updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                                     CONSTRAINT fk_daily_wage_settings_company FOREIGN KEY (company_id) REFERENCES companies(id)
);