-- ============================================================
-- V44: Add DASHBOARD permission and grant to all roles
-- ============================================================

-- 1. Create the Dashboard menu
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT NULL, 'DASHBOARD', 'Dashboard', '/dashboard', 'layout-dashboard', 'SCREEN', 1
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'DASHBOARD');

-- 2. Grant View access to ADMIN
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code = 'DASHBOARD'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

-- 3. Grant View access to HR_EXECUTIVE
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code = 'DASHBOARD'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

-- 4. Grant View access to EMPLOYEE
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'EMPLOYEE' AND m.code = 'DASHBOARD'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);