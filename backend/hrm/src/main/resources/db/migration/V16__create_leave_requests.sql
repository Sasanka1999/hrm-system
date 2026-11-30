CREATE TABLE leave_requests (
                                id BIGINT NOT NULL AUTO_INCREMENT,
                                employee_id BIGINT NOT NULL,

                                leave_type VARCHAR(50) NOT NULL, -- ANNUAL, CASUAL, SICK, NO_PAY
                                start_date DATE NOT NULL,
                                end_date DATE NOT NULL,
                                reason VARCHAR(500) NOT NULL,
                                document_url VARCHAR(255) NULL, -- අප්ලෝඩ් කරන ඩොකුමන්ට් එකේ URL එක

                                status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED

                                admin_comment VARCHAR(255) NULL, -- අනුමත කරන/ප්‍රතික්ෂේප කරන කෙනාගේ කමෙන්ට් එක

                                is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                created_by BIGINT NULL,
                                updated_by BIGINT NULL,

                                PRIMARY KEY (id),
                                CONSTRAINT fk_leave_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;