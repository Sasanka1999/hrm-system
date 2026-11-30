-- ============================================================
-- V32: Employee Salary Structures
-- ============================================================
CREATE TABLE employee_salary_structures (
                                            id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                            employee_id BIGINT NOT NULL,
                                            basic_salary DECIMAL(12,2) NOT NULL,
                                            hra DECIMAL(12,2) NOT NULL DEFAULT 0,
                                            transport_allowance DECIMAL(12,2) NOT NULL DEFAULT 0,
                                            other_allowances DECIMAL(12,2) NOT NULL DEFAULT 0,
                                            effective_from DATE NOT NULL,
                                            notes VARCHAR(500),
                                            is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                            created_by VARCHAR(100),
                                            updated_by VARCHAR(100),
                                            CONSTRAINT fk_salary_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
                                            INDEX idx_salary_emp (employee_id),
                                            INDEX idx_salary_effective (effective_from)
);