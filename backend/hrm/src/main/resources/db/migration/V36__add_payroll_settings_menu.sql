-- ============================================================
-- V36: Add Payroll Settings menu under Payroll
-- ============================================================
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT p.id, 'PAYROLL_SETTINGS', 'Payroll Settings',
       '/payroll/settings', 'settings', 'SCREEN', 3
FROM menus p
WHERE p.code = 'PAYROLL'
  AND NOT EXISTS (SELECT 1 FROM menus WHERE code = 'PAYROLL_SETTINGS');

-- Grant to ADMIN
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code = 'PAYROLL_SETTINGS'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

-- Grant to HR_EXECUTIVE (no delete)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code = 'PAYROLL_SETTINGS'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

SELECT 'V36 done — Payroll Settings menu added' AS info;