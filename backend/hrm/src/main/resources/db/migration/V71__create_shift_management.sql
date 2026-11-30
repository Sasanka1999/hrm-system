-- ============================================================
-- V71: Shift Management System
-- Migrate branch shift times to dedicated shifts table
-- ============================================================

-- 1. Create shifts table
CREATE TABLE shifts (
                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                        company_id BIGINT NOT NULL,
                        code VARCHAR(30) NOT NULL,
                        name VARCHAR(150) NOT NULL,
                        start_time TIME NOT NULL,
                        end_time TIME NOT NULL,
                        break_minutes INT NOT NULL DEFAULT 60,
                        grace_minutes INT NOT NULL DEFAULT 10,
                        half_day_hours DECIMAL(4,2) NOT NULL DEFAULT 4.00,
                        is_night_shift BOOLEAN NOT NULL DEFAULT FALSE,
                        active BOOLEAN NOT NULL DEFAULT TRUE,
                        is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        CONSTRAINT fk_shifts_company FOREIGN KEY (company_id) REFERENCES companies(id),
                        CONSTRAINT uk_shifts_company_code UNIQUE (company_id, code)
);

-- 2. Add shift_id to employees (nullable for backward compatibility)
ALTER TABLE employees ADD COLUMN shift_id BIGINT NULL;
ALTER TABLE employees ADD CONSTRAINT fk_employees_shift FOREIGN KEY (shift_id) REFERENCES shifts(id);

-- 3. For each branch with shift times, create a corresponding Shift record
INSERT INTO shifts (company_id, code, name, start_time, end_time, break_minutes, grace_minutes, half_day_hours, is_night_shift, active, is_deleted, created_at, updated_at)
SELECT
    b.company_id,
    CONCAT('SFT_', b.id),
    CONCAT(b.name, ' Default Shift'),
    b.shift_start_time,
    b.shift_end_time,
    60,
    10,
    4.00,
    FALSE,
    TRUE,
    FALSE,
    NOW(),
    NOW()
FROM branches b
WHERE b.shift_start_time IS NOT NULL
  AND b.shift_end_time IS NOT NULL
  AND b.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM shifts s
    WHERE s.company_id = b.company_id AND s.code = CONCAT('SFT_', b.id)
);

-- 4. Assign each employee to their branch's created Shift
UPDATE employees e
    INNER JOIN branches b ON e.branch_id = b.id
    INNER JOIN shifts s ON s.company_id = b.company_id AND s.code = CONCAT('SFT_', b.id)
    SET e.shift_id = s.id
WHERE e.shift_id IS NULL AND e.is_deleted = FALSE;

-- 5. Create a default "Day Shift" for each company (fallback for employees without branch or shift)
INSERT INTO shifts (company_id, code, name, start_time, end_time, break_minutes, grace_minutes, half_day_hours, is_night_shift, active, is_deleted, created_at, updated_at)
SELECT c.id, 'SFT_DEFAULT', 'Default Day Shift', '08:30:00', '17:30:00', 60, 10, 4.00, FALSE, TRUE, FALSE, NOW(), NOW()
FROM companies c
WHERE c.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM shifts s
    WHERE s.company_id = c.id AND s.code = 'SFT_DEFAULT'
);

-- 6. Assign default shift to any remaining employees without shift
UPDATE employees e
    INNER JOIN shifts s ON s.company_id = e.company_id AND s.code = 'SFT_DEFAULT'
    SET e.shift_id = s.id
WHERE e.shift_id IS NULL AND e.is_deleted = FALSE;

-- 7. Drop the shift columns from branches (data preserved in shifts table)
ALTER TABLE branches DROP COLUMN shift_start_time;
ALTER TABLE branches DROP COLUMN shift_end_time;