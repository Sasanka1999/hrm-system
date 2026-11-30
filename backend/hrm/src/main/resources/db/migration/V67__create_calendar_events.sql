-- V67: Create calendar_events table
CREATE TABLE calendar_events (
                                 id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                 company_id BIGINT NOT NULL,
                                 employee_id BIGINT, -- NULL නම් මේක Company-wide event එකක්
                                 title VARCHAR(200) NOT NULL,
                                 description TEXT,
                                 start_time DATETIME NOT NULL,
                                 end_time DATETIME NOT NULL,
                                 event_type VARCHAR(50) DEFAULT 'TASK', -- TASK, MEETING, REMINDER, HOLIDAY, PERSONAL
                                 is_all_day BOOLEAN DEFAULT FALSE,
                                 is_completed BOOLEAN DEFAULT FALSE,
                                 created_by BIGINT, -- කවුද මේක හැදුවේ කියන employeeId එක
                                 is_deleted BOOLEAN DEFAULT FALSE,
                                 created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                 updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

                                 FOREIGN KEY (company_id) REFERENCES companies(id),
                                 FOREIGN KEY (employee_id) REFERENCES employees(id)
);