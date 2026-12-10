CREATE TABLE pending_employee_reporting_persons (
    id BIGINT NOT NULL AUTO_INCREMENT,
    employee_id BIGINT NOT NULL,
    reporting_company_code VARCHAR(30) NOT NULL,
    reporting_emp_no VARCHAR(30) NOT NULL,
    approval_level INT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    is_deleted TINYINT(1) NOT NULL DEFAULT 0,

    PRIMARY KEY (id),

    CONSTRAINT fk_pending_reporting_employee
        FOREIGN KEY (employee_id) REFERENCES employees(id),

    UNIQUE KEY uk_pending_reporting_employee_level
        (employee_id, approval_level),

    INDEX idx_pending_reporting_lookup
        (reporting_company_code, reporting_emp_no)
) ENGINE=InnoDB;
