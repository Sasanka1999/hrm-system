INSERT INTO companies (code, name, currency_code, timezone)
VALUES ('DEMO', 'Demo Holdings (Pvt) Ltd', 'LKR', 'Asia/Colombo');

INSERT INTO roles (company_id, code, name, description, system_role)
SELECT c.id, 'ADMIN',        'Administrator', 'Full system access',  1 FROM companies c
UNION ALL SELECT c.id, 'HR_EXECUTIVE', 'HR Executive',  'HR operations',       1 FROM companies c
UNION ALL SELECT c.id, 'EMPLOYEE',     'Employee',      'Self service only',   1 FROM companies c;

INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order) VALUES
                                                                                  (NULL, 'SETUP',      'Setup',                NULL, 'settings', 'GROUP', 10),
                                                                                  (NULL, 'ORG_SETUP',  'Organization Setup',   NULL, 'building', 'GROUP', 20),
                                                                                  (NULL, 'USER_ADMIN', 'User Administration',  NULL, 'shield',   'GROUP', 30),
                                                                                  (NULL, 'ESS',        'Self Service (ESS)',   NULL, 'user',     'GROUP', 40);

SET @org  := (SELECT id FROM menus WHERE code = 'ORG_SETUP');
SET @usr  := (SELECT id FROM menus WHERE code = 'USER_ADMIN');
SET @ess  := (SELECT id FROM menus WHERE code = 'ESS');

INSERT INTO menus (parent_id, code, name, route, menu_type, sort_order) VALUES
                                                                            (@org, 'ORG_COMPANY',     'Company',        '/setup/organization/company',     'SCREEN', 1),
                                                                            (@org, 'ORG_BRANCH',      'Branch',         '/setup/organization/branch',      'SCREEN', 2),
                                                                            (@org, 'ORG_DEPARTMENT',  'Department',     '/setup/organization/department',  'SCREEN', 3),
                                                                            (@org, 'ORG_DESIGNATION', 'Designation',    '/setup/organization/designation', 'SCREEN', 4),
                                                                            (@org, 'ORG_GRADE',       'Grade',          '/setup/organization/grade',       'SCREEN', 5),
                                                                            (@usr, 'USER_USERS',      'Users',          '/admin/users',                    'SCREEN', 1),
                                                                            (@usr, 'USER_ROLES',      'Roles',          '/admin/roles',                    'SCREEN', 2),
                                                                            (@usr, 'USER_ROLE_RIGHTS','Role Rights',    '/admin/role-rights',              'SCREEN', 3),
                                                                            (@ess, 'ESS_PROFILE',     'My Profile',     '/ess/profile',                    'SCREEN', 1);

INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r CROSS JOIN menus m
WHERE r.code = 'ADMIN';

INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 0, 0
FROM roles r JOIN menus m ON m.code LIKE 'ORG_%' OR m.code LIKE 'USER_%'
WHERE r.code = 'HR_EXECUTIVE';