-- 1. Employees table එකට අලුත් fields එකතු කිරීම
ALTER TABLE employees
    ADD COLUMN gender VARCHAR(20) NULL,
ADD COLUMN marital_status VARCHAR(30) NULL,
ADD COLUMN nationality VARCHAR(100) DEFAULT 'Sri Lankan',
ADD COLUMN religion VARCHAR(50) NULL,
ADD COLUMN race VARCHAR(50) NULL,
ADD COLUMN blood_group VARCHAR(10) NULL,
ADD COLUMN total_experience_years INT NULL,
ADD COLUMN highest_education_level VARCHAR(100) NULL,
ADD COLUMN passport_no VARCHAR(30) NULL,
ADD COLUMN passport_expiry DATE NULL,
ADD COLUMN driving_license_no VARCHAR(30) NULL,
ADD COLUMN driving_license_category VARCHAR(20) NULL;

-- 2. Previous Employment History Table
CREATE TABLE employee_previous_employments (
                                               id BIGINT NOT NULL AUTO_INCREMENT,
                                               employee_id BIGINT NOT NULL,
                                               job_title VARCHAR(150) NOT NULL,
                                               company_name VARCHAR(150) NOT NULL,
                                               start_date DATE NOT NULL,
                                               end_date DATE NULL,
                                               reason_for_leaving VARCHAR(255) NULL,
                                               is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                               created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                               updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                               created_by BIGINT NULL,
                                               updated_by BIGINT NULL,
                                               PRIMARY KEY (id),
                                               CONSTRAINT fk_emp_history FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;

-- 3. Employee Skills Table
CREATE TABLE employee_skills (
                                 id BIGINT NOT NULL AUTO_INCREMENT,
                                 employee_id BIGINT NOT NULL,
                                 skill_name VARCHAR(100) NOT NULL,
                                 proficiency VARCHAR(30) NOT NULL DEFAULT 'INTERMEDIATE', -- BEGINNER, INTERMEDIATE, EXPERT
                                 years_of_experience INT NULL,
                                 is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                 updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                 created_by BIGINT NULL,
                                 updated_by BIGINT NULL,
                                 PRIMARY KEY (id),
                                 CONSTRAINT fk_emp_skill FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;

-- 4. Employee Languages Table
CREATE TABLE employee_languages (
                                    id BIGINT NOT NULL AUTO_INCREMENT,
                                    employee_id BIGINT NOT NULL,
                                    language VARCHAR(50) NOT NULL,
                                    proficiency VARCHAR(30) NOT NULL DEFAULT 'INTERMEDIATE',
                                    is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                    created_by BIGINT NULL,
                                    updated_by BIGINT NULL,
                                    PRIMARY KEY (id),
                                    CONSTRAINT fk_emp_lang FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;