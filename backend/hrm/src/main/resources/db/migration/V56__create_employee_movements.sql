CREATE TABLE employee_movements (
                                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                    employee_id BIGINT NOT NULL,
                                    company_id BIGINT NOT NULL,

                                    movement_type VARCHAR(30) NOT NULL,
                                    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

                                    old_branch_id BIGINT NULL,
                                    old_department_id BIGINT NULL,
                                    old_designation_id BIGINT NULL,
                                    old_grade_id BIGINT NULL,
                                    old_basic_salary DECIMAL(12,2) NULL,

                                    new_branch_id BIGINT NULL,
                                    new_department_id BIGINT NULL,
                                    new_designation_id BIGINT NULL,
                                    new_grade_id BIGINT NULL,
                                    new_basic_salary DECIMAL(12,2) NULL,

                                    effective_date DATE NOT NULL,
                                    reason VARCHAR(500) NULL,
                                    notes VARCHAR(1000) NULL,

                                    requested_by_user_id BIGINT NULL,
                                    requested_at DATETIME NULL,
                                    approved_by_user_id BIGINT NULL,
                                    approved_at DATETIME NULL,
                                    rejected_by_user_id BIGINT NULL,
                                    rejected_at DATETIME NULL,
                                    rejection_reason VARCHAR(500) NULL,
                                    applied_at DATETIME NULL,

                                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                    created_by BIGINT NULL,
                                    updated_by BIGINT NULL,
                                    is_deleted BOOLEAN DEFAULT FALSE,

                                    CONSTRAINT fk_mov_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
                                    CONSTRAINT fk_mov_company FOREIGN KEY (company_id) REFERENCES companies(id),
                                    CONSTRAINT fk_mov_old_branch FOREIGN KEY (old_branch_id) REFERENCES branches(id),
                                    CONSTRAINT fk_mov_old_dept FOREIGN KEY (old_department_id) REFERENCES departments(id),
                                    CONSTRAINT fk_mov_old_desig FOREIGN KEY (old_designation_id) REFERENCES designations(id),
                                    CONSTRAINT fk_mov_old_grade FOREIGN KEY (old_grade_id) REFERENCES grades(id),
                                    CONSTRAINT fk_mov_new_branch FOREIGN KEY (new_branch_id) REFERENCES branches(id),
                                    CONSTRAINT fk_mov_new_dept FOREIGN KEY (new_department_id) REFERENCES departments(id),
                                    CONSTRAINT fk_mov_new_desig FOREIGN KEY (new_designation_id) REFERENCES designations(id),
                                    CONSTRAINT fk_mov_new_grade FOREIGN KEY (new_grade_id) REFERENCES grades(id)
);

CREATE INDEX idx_mov_employee ON employee_movements(employee_id);
CREATE INDEX idx_mov_company_status ON employee_movements(company_id, status);
CREATE INDEX idx_mov_effective ON employee_movements(status, effective_date);