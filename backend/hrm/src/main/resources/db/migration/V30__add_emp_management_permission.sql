-- ============================================================
-- V30: Add EMP_MANAGEMENT permission (missing from V3 seed)
-- ============================================================
-- This fixes: HR Executive cannot see the Employees menu because
-- EMP_MANAGEMENT was never seeded into the menus table.

-- 1. Create the menu/permission entry
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
VALUES (NULL, 'EMP_MANAGEMENT', 'Employees', '/employees', 'users', 'SCREEN', 70);

-- 2. Grant FULL access to ADMIN role
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code = 'EMP_MANAGEMENT';

-- 3. Grant (view + add + update) to HR_EXECUTIVE (no delete — HR shouldn't delete employees)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code = 'EMP_MANAGEMENT';

-- 4. Verify (only shows in Flyway logs)
SELECT 'V30 done — EMP_MANAGEMENT created and granted' AS info;