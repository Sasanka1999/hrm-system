-- Short leave වලට වෙලාවන් සේව් කරන්න
ALTER TABLE leave_requests ADD COLUMN start_time TIME NULL;
ALTER TABLE leave_requests ADD COLUMN end_time TIME NULL;

-- CompanyLeaveSettings වලට අලුත් සෙනසුරාදා ලොජික් එකට කොලම්ස්
ALTER TABLE company_leave_settings ADD COLUMN saturday_first_two_off BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE company_leave_settings ADD COLUMN saturday_last_half_day BOOLEAN NOT NULL DEFAULT TRUE;