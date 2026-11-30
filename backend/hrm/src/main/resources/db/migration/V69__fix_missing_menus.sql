-- V69: Fix missing menus (Calendar, OT Approvals, etc.)
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'CALENDAR', 'Calendar', '/calendar', 'calendar', 'MENU', 10, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'CALENDAR');

INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
SELECT 'OT_APPROVALS', 'OT Approvals', '/attendance/ot-approvals', 'clock', 'MENU', 60, TRUE, FALSE, NOW(), NOW()
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'OT_APPROVALS');

-- SUPER_ADMIN සහ ADMIN ට අලුත් ඒවාට අවසර දීම
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, TRUE, TRUE, TRUE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code IN ('SUPER_ADMIN', 'ADMIN')
  AND m.code IN ('CALENDAR', 'OT_APPROVALS')
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp
    WHERE rp.role_id = r.id AND rp.menu_id = m.id
);