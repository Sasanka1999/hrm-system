-- ============================================================
-- V91: Add Daily Wage Payroll menu under Payroll
-- ============================================================

-- 1. Insert the new Menu item
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT p.id, 'DAILY_WAGE_PAYROLL', 'Daily Wage Payroll',
       '/payroll/daily-wage', 'calendar', 'SCREEN', 4
FROM menus p
WHERE p.code = 'PAYROLL'
  AND NOT EXISTS (SELECT 1 FROM menus WHERE code = 'DAILY_WAGE_PAYROLL');

-- 2. Grant full access to ADMIN
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code = 'DAILY_WAGE_PAYROLL'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

-- 3. Grant access to HR_EXECUTIVE (no delete)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code = 'DAILY_WAGE_PAYROLL'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

SELECT 'V91 done — Daily Wage Payroll menu added' AS info;