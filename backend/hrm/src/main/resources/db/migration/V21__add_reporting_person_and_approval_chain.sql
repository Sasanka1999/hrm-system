-- 1. Employee ට Reporting Person එකක් දෙන්න
ALTER TABLE employees
    ADD COLUMN reporting_person_id BIGINT NULL,
ADD CONSTRAINT fk_emp_reporting_person FOREIGN KEY (reporting_person_id) REFERENCES employees (id);

-- 2. Leave Request එකට දැන් Approve කරන්න ඉන්න කෙනා (Current Approver) දෙන්න
ALTER TABLE leave_requests
    ADD COLUMN current_approver_id BIGINT NULL,
ADD CONSTRAINT fk_leave_current_approver FOREIGN KEY (current_approver_id) REFERENCES employees (id);