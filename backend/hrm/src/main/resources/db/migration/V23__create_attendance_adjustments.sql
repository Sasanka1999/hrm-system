CREATE TABLE attendance_adjustments (
                                        id BIGINT NOT NULL AUTO_INCREMENT,
                                        employee_id BIGINT NOT NULL,
                                        punch_time DATETIME(6) NOT NULL,
                                        punch_type VARCHAR(20) NOT NULL, -- IN හෝ OUT
                                        reason VARCHAR(500) NOT NULL,
                                        status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, CANCELLED
                                        current_approver_id BIGINT NULL,

                                        is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                        created_by BIGINT NULL,
                                        updated_by BIGINT NULL,

                                        PRIMARY KEY (id),
                                        CONSTRAINT fk_adj_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
                                        CONSTRAINT fk_adj_current_approver FOREIGN KEY (current_approver_id) REFERENCES employees (id)
) ENGINE=InnoDB;