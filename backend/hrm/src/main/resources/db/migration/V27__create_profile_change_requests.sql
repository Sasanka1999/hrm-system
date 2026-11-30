CREATE TABLE profile_change_requests (
                                         id BIGINT NOT NULL AUTO_INCREMENT,
                                         employee_id BIGINT NOT NULL,
                                         change_type VARCHAR(50) NOT NULL,    -- BANK_DETAIL, EMERGENCY_CONTACT
                                         request_data TEXT NOT NULL,          -- JSON payload
                                         status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
                                         current_approver_id BIGINT NULL,
                                         admin_comment VARCHAR(500) NULL,
                                         is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                         created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                         updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                         created_by BIGINT NULL,
                                         updated_by BIGINT NULL,
                                         PRIMARY KEY (id),
                                         CONSTRAINT fk_pcr_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
                                         CONSTRAINT fk_pcr_approver FOREIGN KEY (current_approver_id) REFERENCES employees (id)
) ENGINE=InnoDB;