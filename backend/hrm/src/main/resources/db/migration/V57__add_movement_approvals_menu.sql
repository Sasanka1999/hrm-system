-- V57: Add Movement Approvals menu and role permissions
-- Actual schema: role_permissions uses can_view, can_add, can_update, can_delete
-- (NOT can_create / can_edit — that was the previous failure)

-- Cleanup any partial data (idempotent — safe to re-run)
DELETE FROM role_permissions WHERE menu_id IN (SELECT id FROM menus WHERE code = 'MOVEMENT_APPROVALS');
DELETE FROM menus WHERE code = 'MOVEMENT_APPROVALS';

-- 1. Insert the menu entry
INSERT INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
VALUES ('MOVEMENT_APPROVALS', 'Movement Approvals', '/movements', 'activity', 'MENU', 65, TRUE, FALSE, NOW(), NOW());

-- 2. Grant permissions to SUPER_ADMIN and ADMIN roles
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, TRUE, TRUE, FALSE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code IN ('SUPER_ADMIN', 'ADMIN')
  AND m.code = 'MOVEMENT_APPROVALS'
  AND r.is_deleted = FALSE
  AND m.is_deleted = FALSE;