-- 1. Create Employee Types Table
CREATE TABLE employee_types (
                                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                name VARCHAR(100) NOT NULL UNIQUE,
                                description VARCHAR(255),
                                is_active BOOLEAN DEFAULT TRUE,
                                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO employee_types (name, description) VALUES
                                                   ('Permanent', 'Permanent Employee'),
                                                   ('Probationary', 'Probationary Employee'),
                                                   ('Contract', 'Contract Employee'),
                                                   ('Temporary', 'Temporary Employee'),
                                                   ('Intern', 'Intern'),
                                                   ('Trainee', 'Trainee'),
                                                   ('Apprentice', 'Apprentice'),
                                                   ('Casual', 'Casual Employee'),
                                                   ('Daily Paid', 'Daily Paid Employee'),
                                                   ('Part-Time', 'Part-Time Employee'),
                                                   ('Fixed-Term', 'Fixed-Term Employee'),
                                                   ('Seasonal', 'Seasonal Employee');

-- 2. Create Employment Statuses Table
CREATE TABLE employment_statuses (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     name VARCHAR(100) NOT NULL UNIQUE,
                                     description VARCHAR(255),
                                     is_active BOOLEAN DEFAULT TRUE,
                                     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO employment_statuses (name, description) VALUES
                                                        ('Active', 'Currently Active'),
                                                        ('Inactive', 'Temporarily Inactive'),
                                                        ('On Probation', 'On Probation Period'),
                                                        ('Confirmed', 'Confirmed Permanent'),
                                                        ('Resigned', 'Resigned'),
                                                        ('Terminated', 'Terminated'),
                                                        ('Retired', 'Retired'),
                                                        ('Suspended', 'Suspended'),
                                                        ('On Notice', 'Serving Notice Period'),
                                                        ('Deceased', 'Deceased');

-- 3. Create Company HR Settings Table
CREATE TABLE company_hr_settings (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     company_id BIGINT NOT NULL UNIQUE,
                                     default_probation_months INT DEFAULT 6,
                                     max_probation_extension_months INT DEFAULT 3,
                                     probation_notification_days INT DEFAULT 7,
                                     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                     CONSTRAINT fk_hr_settings_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 4. Create Probation Reviews Table
CREATE TABLE probation_reviews (
                                   id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                   employee_id BIGINT NOT NULL,
                                   reviewer_id BIGINT NOT NULL,
                                   review_date DATE NOT NULL,
                                   status VARCHAR(50) NOT NULL,
                                   extension_months INT,
                                   comments TEXT,
                                   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                   CONSTRAINT fk_probation_reviews_emp FOREIGN KEY (employee_id) REFERENCES employees(id),
                                   CONSTRAINT fk_probation_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES employees(id)
);

-- 5. Alter Employees Table
ALTER TABLE employees
    ADD COLUMN employee_type_id BIGINT,
ADD COLUMN employment_status_id BIGINT,
ADD COLUMN probation_end_date DATE,
ADD COLUMN probation_extended BOOLEAN DEFAULT FALSE;

ALTER TABLE employees
    ADD CONSTRAINT fk_employees_emp_type FOREIGN KEY (employee_type_id) REFERENCES employee_types(id),
ADD CONSTRAINT fk_employees_emp_status FOREIGN KEY (employment_status_id) REFERENCES employment_statuses(id);

-- Drop the old enum column if it exists (it was called employment_status)
ALTER TABLE employees DROP COLUMN employment_status;