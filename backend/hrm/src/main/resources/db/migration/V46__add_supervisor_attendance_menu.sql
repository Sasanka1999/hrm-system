-- ============================================================
-- V46: Add Supervisor Attendance Menu & Permission
-- ============================================================
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT p.id, 'SUPERVISOR_ATTENDANCE', 'Team Attendance', '/attendance/team', 'users', 'SCREEN', 4
FROM menus p
WHERE p.code = 'ATTENDANCE'
  AND NOT EXISTS (SELECT 1 FROM menus WHERE code = 'SUPERVISOR_ATTENDANCE');

-- Grant to ADMIN and HR (if not exists)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code IN ('ADMIN', 'HR_EXECUTIVE') AND m.code = 'SUPERVISOR_ATTENDANCE'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

-- Grant to EMPLOYEE (Supervisors are usually just employees with subordinates)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'EMPLOYEE' AND m.code = 'SUPERVISOR_ATTENDANCE'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);