CREATE TABLE attendances (
                             id BIGINT NOT NULL AUTO_INCREMENT,
                             employee_id BIGINT NOT NULL,
                             branch_id BIGINT NULL,

                             punch_time DATETIME(6) NOT NULL,
                             punch_type VARCHAR(20) NOT NULL, -- 'IN' හෝ 'OUT'

                             latitude DECIMAL(10, 8) NOT NULL,
                             longitude DECIMAL(11, 8) NOT NULL,
                             distance_from_branch DOUBLE NOT NULL, -- මීටර් වලින්

                             status VARCHAR(20) NOT NULL, -- 'VALID' හෝ 'OUT_OF_FENCE'

                             is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                             created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                             updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                             created_by BIGINT NULL,
                             updated_by BIGINT NULL,

                             PRIMARY KEY (id),
                             CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
                             CONSTRAINT fk_attendance_branch FOREIGN KEY (branch_id) REFERENCES branches (id)
) ENGINE=InnoDB;