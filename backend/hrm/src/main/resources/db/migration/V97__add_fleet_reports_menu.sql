-- 1. Insert the new Menu (Fuel Reports) under the 'FLEET' parent menu
INSERT INTO menus (
    code,
    name,
    route,
    icon,
    menu_type,
    sort_order,
    active,
    is_deleted,
    created_at,
    updated_at,
    parent_id
)
VALUES (
           'FLEET_REPORTS',
           'Fuel Reports',
           '/fleet/reports',
           'BarChart3',
           'MENU',
           1,
           TRUE,
           FALSE,
           NOW(),
           NOW(),
           (SELECT id FROM (SELECT id FROM menus WHERE code = 'FLEET' LIMIT 1) AS temp)
       );

-- 2. Assign 'Can View' permission to the ADMIN role for the new menu
INSERT INTO role_permissions (
    role_id,
    menu_id,
    can_view,
    can_add,
    can_update,
    can_delete,
    is_deleted,
    created_at,
    updated_at
)
VALUES (
           (SELECT id FROM (SELECT id FROM roles WHERE code = 'ADMIN' LIMIT 1) AS temp_role),
           (SELECT id FROM (SELECT id FROM menus WHERE code = 'FLEET_REPORTS' LIMIT 1) AS temp_menu),
           TRUE,
           FALSE,
           FALSE,
           FALSE,
           FALSE,
           NOW(),
           NOW()
       );

-- 3. (Optional) Assign 'Can View' permission to the HR_EXECUTIVE role
INSERT INTO role_permissions (
    role_id,
    menu_id,
    can_view,
    can_add,
    can_update,
    can_delete,
    is_deleted,
    created_at,
    updated_at
)
VALUES (
           (SELECT id FROM (SELECT id FROM roles WHERE code = 'HR_EXECUTIVE' LIMIT 1) AS temp_role2),
           (SELECT id FROM (SELECT id FROM menus WHERE code = 'FLEET_REPORTS' LIMIT 1) AS temp_menu2),
           TRUE,
           FALSE,
           FALSE,
           FALSE,
           FALSE,
           NOW(),
           NOW()
       );