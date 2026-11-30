-- ============================================================
-- V29: Add Employee Analytics menu + permission
-- ============================================================

-- 1. Create 'Reports' parent group (if not exists)
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT NULL, 'REPORTS', 'Reports', NULL, 'chart-bar', 'GROUP', 35
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'REPORTS');

SET @reports := (SELECT id FROM menus WHERE code = 'REPORTS');

-- 2. Add Employee Analytics screen (the actual permission)
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
VALUES (@reports, 'HR_ANALYTICS', 'Employee Analytics', '/reports/employee-analytics', 'chart-bar', 'SCREEN', 1);

-- 3. Grant full access to ADMIN role
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code = 'HR_ANALYTICS';

-- 4. Grant view-only access to HR_EXECUTIVE role
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code = 'HR_ANALYTICS';