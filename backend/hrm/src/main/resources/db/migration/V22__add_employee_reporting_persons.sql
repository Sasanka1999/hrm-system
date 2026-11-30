CREATE TABLE employee_reporting_persons (
                                            id BIGINT NOT NULL AUTO_INCREMENT,
                                            employee_id BIGINT NOT NULL,
                                            reporting_person_id BIGINT NOT NULL,
                                            approval_level INT NOT NULL DEFAULT 1,
                                            is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                            created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                            updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                            created_by BIGINT NULL,
                                            updated_by BIGINT NULL,
                                            PRIMARY KEY (id),
                                            CONSTRAINT fk_erp_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
                                            CONSTRAINT fk_erp_reporting FOREIGN KEY (reporting_person_id) REFERENCES employees (id),
                                            UNIQUE KEY uk_emp_reporting (employee_id, reporting_person_id)
) ENGINE=InnoDB;

-- දැනට තියෙන දත්ත අලුත් Table එකට Copy කිරීම
INSERT INTO employee_reporting_persons (employee_id, reporting_person_id, approval_level, created_at, updated_at)
SELECT id, reporting_person_id, 1, NOW(), NOW()
FROM employees
WHERE reporting_person_id IS NOT NULL;