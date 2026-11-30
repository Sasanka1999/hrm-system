-- V68: Add Calendar Menu and Permissions
-- Check if it already exists to avoid duplicate errors
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'CALENDAR', 'Calendar', '/calendar', 'calendar', 'MENU', 10, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'CALENDAR');

-- Grant default permissions to SUPER_ADMIN, ADMIN, and HR
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, TRUE, TRUE, TRUE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code IN ('SUPER_ADMIN', 'ADMIN', 'HR_EXECUTIVE')
  AND m.code = 'CALENDAR'
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.role_id = r.id AND rp.menu_id = m.id
);

-- Give default view access to Employee
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, FALSE, FALSE, FALSE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code = 'EMPLOYEE'
  AND m.code = 'CALENDAR'
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.role_id = r.id AND rp.menu_id = m.id
);