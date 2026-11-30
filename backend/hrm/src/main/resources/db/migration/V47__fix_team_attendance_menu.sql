-- ============================================================
-- V47: Force Insert Team Attendance Menu
-- ============================================================

-- 1. කලින් අර්ධ වශයෙන් හැදුනු දේවල් තියෙනවා නම් ඒවා අයින් කරන්න
DELETE FROM role_permissions WHERE menu_id IN (SELECT id FROM menus WHERE code = 'SUPERVISOR_ATTENDANCE');
DELETE FROM menus WHERE code = 'SUPERVISOR_ATTENDANCE';

-- 2. අලුත් Menu එක හදන්න (Parent එක නැතත් Top-level එකක් විදිහට හරි හැදෙන්න)
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT
    (SELECT id FROM menus WHERE code = 'ATTENDANCE' OR name = 'Attendance' LIMIT 1),
    'SUPERVISOR_ATTENDANCE',
    'Team Attendance',
    '/attendance/team',
    'users',
    'SCREEN',
    66;

-- 3. හැම රෝල් එකකටම අවසර දෙන්න
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code IN ('ADMIN', 'HR_EXECUTIVE', 'EMPLOYEE')
  AND m.code = 'SUPERVISOR_ATTENDANCE';