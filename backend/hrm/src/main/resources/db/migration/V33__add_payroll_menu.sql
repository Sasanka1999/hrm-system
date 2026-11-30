-- ============================================================
-- V33: Add Payroll menu group + Salary Structure screen
-- ============================================================
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT NULL, 'PAYROLL', 'Payroll', NULL, 'money', 'GROUP', 45
    WHERE NOT EXISTS (SELECT 1 FROM menus WHERE code = 'PAYROLL');

SET @payroll := (SELECT id FROM menus WHERE code = 'PAYROLL');

-- Payroll Runs screen (Phase 2)
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
VALUES (@payroll, 'PAYROLL_RUNS', 'Payroll Runs', '/payroll/runs', 'calculator', 'SCREEN', 1);

-- My Payslips (employee self-service)
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
VALUES (@payroll, 'MY_PAYSLIPS', 'My Payslips', '/payroll/my-payslips', 'file-text', 'SCREEN', 2);

-- Grants: ADMIN full, HR_EXECUTIVE full (except delete), EMPLOYEE view own payslips only
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code IN ('PAYROLL', 'PAYROLL_RUNS', 'MY_PAYSLIPS');

INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code IN ('PAYROLL', 'PAYROLL_RUNS', 'MY_PAYSLIPS');

-- Employee gets MY_PAYSLIPS only (view own)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'EMPLOYEE' AND m.code = 'MY_PAYSLIPS';

SELECT 'V33 done — Payroll menu created' AS info;