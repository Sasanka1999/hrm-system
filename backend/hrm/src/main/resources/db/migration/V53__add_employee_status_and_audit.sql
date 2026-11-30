-- 1. Employee Status එකට අලුත් Column එකක් (Active, Resigned, etc.)
ALTER TABLE employees
    ADD COLUMN employment_status VARCHAR(50) DEFAULT 'ACTIVE';

-- (මෙතන තිබුණු UPDATE statement එක අයින් කළා, මොකද default එකම ACTIVE නිසා)

-- 2. Audit Logs Table එක
CREATE TABLE audit_logs (
                            id BIGINT AUTO_INCREMENT PRIMARY KEY,
                            user_id BIGINT NULL,
                            username VARCHAR(100),
                            action VARCHAR(50) NOT NULL, -- CREATE, UPDATE, DELETE, RESIGN
                            module VARCHAR(100) NOT NULL, -- Employee, Payroll, Attendance
                            record_id BIGINT NULL,
                            old_values TEXT,
                            new_values TEXT,
                            ip_address VARCHAR(50),
                            action_status VARCHAR(20), -- SUCCESS, FAILED
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                            is_deleted BOOLEAN DEFAULT FALSE
);