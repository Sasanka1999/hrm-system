CREATE TABLE employees (
                           id                BIGINT       NOT NULL AUTO_INCREMENT,
                           company_id        BIGINT       NOT NULL,
                           branch_id         BIGINT       NULL,
                           department_id     BIGINT       NULL,
                           designation_id    BIGINT       NULL,
                           grade_id          BIGINT       NULL,

                           emp_no            VARCHAR(30)  NOT NULL,
                           first_name        VARCHAR(80)  NOT NULL,
                           last_name         VARCHAR(80)  NOT NULL,
                           email             VARCHAR(150) NULL,
                           mobile            VARCHAR(30)  NULL,
                           date_of_birth     DATE         NULL,
                           date_of_joining   DATE         NULL,
                           employment_type   VARCHAR(30)  NOT NULL DEFAULT 'FULL_TIME', -- FULL_TIME, PART_TIME, CONTRACT

                           is_deleted        TINYINT(1)   NOT NULL DEFAULT 0,
                           created_at        DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                           updated_at        DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                           created_by        BIGINT       NULL,
                           updated_by        BIGINT       NULL,
                           PRIMARY KEY (id),
                           UNIQUE KEY uk_employees_company_empno (company_id, emp_no),
                           CONSTRAINT fk_employees_company FOREIGN KEY (company_id) REFERENCES companies (id),
                           CONSTRAINT fk_employees_branch FOREIGN KEY (branch_id) REFERENCES branches (id),
                           CONSTRAINT fk_employees_department FOREIGN KEY (department_id) REFERENCES departments (id),
                           CONSTRAINT fk_employees_designation FOREIGN KEY (designation_id) REFERENCES designations (id),
                           CONSTRAINT fk_employees_grade FOREIGN KEY (grade_id) REFERENCES grades (id)
) ENGINE = InnoDB;