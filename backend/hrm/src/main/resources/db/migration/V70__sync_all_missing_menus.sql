-- V70: Sync all missing menus from frontend App.tsx

-- 1. Calendar
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'CALENDAR', 'Calendar', '/calendar', 'calendar', 'MENU', 10, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'CALENDAR');

-- 2. OT Approvals
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'OT_APPROVALS', 'OT Approvals', '/attendance/ot-approvals', 'clock', 'MENU', 60, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'OT_APPROVALS');

-- 3. Notice Board
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'NOTICE_BOARD', 'Notice Board', '/notices', 'megaphone', 'MENU', 20, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'NOTICE_BOARD');

-- 4. Attendance Adjustment Approvals
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'ATTENDANCE_ADJUSTMENT', 'Adjustment Approvals', '/attendance/adjustment-approvals', 'shield', 'MENU', 55, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'ATTENDANCE_ADJUSTMENT');

-- 5. Leave Settings
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'LEAVE_SETTINGS', 'Leave Settings', '/leaves/settings', 'settings', 'MENU', 70, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'LEAVE_SETTINGS');

-- 6. All Employees
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'EMP_MANAGEMENT', 'Employees', '/employees', 'users', 'MENU', 30, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'EMP_MANAGEMENT');

-- 7. Audit Logs
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'AUDIT_LOGS', 'Audit Logs', '/admin/audit-logs', 'shield', 'MENU', 100, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'AUDIT_LOGS');


-- ==========================================
-- දැන් අලුතින් ආපු හැම Menu එකකටම SUPER_ADMIN සහ ADMIN ට අවසර දෙමු
-- ==========================================
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, TRUE, TRUE, TRUE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code IN ('SUPER_ADMIN', 'ADMIN')
  AND m.code IN ('CALENDAR', 'OT_APPROVALS', 'NOTICE_BOARD', 'ATTENDANCE_ADJUSTMENT', 'LEAVE_SETTINGS', 'EMP_MANAGEMENT', 'AUDIT_LOGS')
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.role_id = r.id AND rp.menu_id = m.id
);