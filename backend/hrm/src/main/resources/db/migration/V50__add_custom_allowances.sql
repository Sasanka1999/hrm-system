-- 1. නව Allowances Table එක
CREATE TABLE employee_allowances (
                                     id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                     employee_id BIGINT NOT NULL,
                                     allowance_name VARCHAR(100) NOT NULL,
                                     amount DECIMAL(12,2) NOT NULL,
                                     payment_day INT DEFAULT 0, -- 0 = Main Payroll එක්ක, 10 = 10 වෙනිදා, 15 = 15 වෙනිදා
                                     is_on_hold BOOLEAN DEFAULT FALSE,
                                     is_active BOOLEAN DEFAULT TRUE,
                                     is_deleted BOOLEAN DEFAULT FALSE,
                                     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                     created_by BIGINT,
                                     updated_by BIGINT,
                                     CONSTRAINT fk_allowance_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- 2. Salary Hold කරන්න පුළුවන් වෙන්න Salary Structure එකට Column එකක්
ALTER TABLE employee_salary_structures
    ADD COLUMN is_salary_on_hold BOOLEAN DEFAULT FALSE;