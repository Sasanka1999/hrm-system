CREATE TABLE company_leave_settings (
                                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                        company_id BIGINT NOT NULL UNIQUE,
                                        annual_leaves INT NOT NULL DEFAULT 14,
                                        casual_leaves INT NOT NULL DEFAULT 7,
                                        sick_leaves INT NOT NULL DEFAULT 14,
                                        saturday_half_day BOOLEAN NOT NULL DEFAULT FALSE,
                                        sunday_working BOOLEAN NOT NULL DEFAULT FALSE,
                                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                        created_by BIGINT NULL,
                                        updated_by BIGINT NULL,
                                        is_deleted BOOLEAN DEFAULT FALSE,
                                        CONSTRAINT fk_leave_settings_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);