-- V73: Add Shift Management menu and permissions

-- 1. Insert the menu
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'SHIFT_MANAGEMENT', 'Shift Management', '/organization/shifts', 'clock', 'MENU', 25, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'SHIFT_MANAGEMENT');

-- 2. Grant permissions to SUPER_ADMIN, ADMIN, HR_EXECUTIVE
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, TRUE, TRUE, TRUE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code IN ('SUPER_ADMIN', 'ADMIN', 'HR_EXECUTIVE')
  AND m.code = 'SHIFT_MANAGEMENT'
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.role_id = r.id AND rp.menu_id = m.id
);

-- 3. Grant view-only to EMPLOYEE
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, FALSE, FALSE, FALSE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code = 'EMPLOYEE'
  AND m.code = 'SHIFT_MANAGEMENT'
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.role_id = r.id AND rp.menu_id = m.id
);