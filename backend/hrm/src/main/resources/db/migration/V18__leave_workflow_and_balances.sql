-- 1. නිවාඩු ශේෂය තියාගන්න Table එක
CREATE TABLE leave_balances (
                                id BIGINT NOT NULL AUTO_INCREMENT,
                                employee_id BIGINT NOT NULL,
                                leave_type VARCHAR(50) NOT NULL, -- ANNUAL, CASUAL, SICK
                                total_days INT NOT NULL,
                                used_days INT NOT NULL DEFAULT 0,
                                year INT NOT NULL,
                                is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                created_by BIGINT NULL,
                                updated_by BIGINT NULL,
                                PRIMARY KEY (id),
                                UNIQUE KEY uk_emp_type_year (employee_id, leave_type, year),
                                CONSTRAINT fk_leave_bal_emp FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;

-- 2. Leave Request එකට Covering Person සහ Cover Status එකතු කිරීම
ALTER TABLE leave_requests
    ADD COLUMN covering_person_id BIGINT NULL,
ADD COLUMN cover_status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
ADD CONSTRAINT fk_leave_cover_person FOREIGN KEY (covering_person_id) REFERENCES employees (id);