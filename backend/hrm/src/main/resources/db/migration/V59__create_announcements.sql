CREATE TABLE announcements (
                               id BIGINT AUTO_INCREMENT PRIMARY KEY,
                               company_id BIGINT NOT NULL,
                               title VARCHAR(200) NOT NULL,
                               content TEXT NOT NULL,
                               priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- NORMAL, HIGH, URGENT
                               target_branch_id BIGINT NULL,
                               target_department_id BIGINT NULL,
                               expiry_date DATE NOT NULL,
                               is_popup BOOLEAN NOT NULL DEFAULT FALSE,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                               updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                               created_by BIGINT NULL,
                               updated_by BIGINT NULL,
                               is_deleted BOOLEAN DEFAULT FALSE,

                               CONSTRAINT fk_announcement_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
                               CONSTRAINT fk_announcement_branch FOREIGN KEY (target_branch_id) REFERENCES branches(id) ON DELETE CASCADE,
                               CONSTRAINT fk_announcement_dept FOREIGN KEY (target_department_id) REFERENCES departments(id) ON DELETE CASCADE
);