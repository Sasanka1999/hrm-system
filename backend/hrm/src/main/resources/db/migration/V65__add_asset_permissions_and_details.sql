-- 1. Add details column to assets
ALTER TABLE assets ADD COLUMN details TEXT NULL;

-- 2. Add Asset Management Menu
INSERT IGNORE INTO menus (code, name, route, icon, menu_type, sort_order, active, is_deleted, created_at, updated_at)
VALUES ('ASSET_MANAGEMENT', 'Asset Management', '/assets', 'box', 'MENU', 60, TRUE, FALSE, NOW(), NOW());

-- 3. Give permissions to SUPER_ADMIN and ADMIN
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete, is_deleted, created_at, updated_at)
SELECT r.id, m.id, TRUE, TRUE, TRUE, FALSE, FALSE, NOW(), NOW()
FROM roles r
         CROSS JOIN menus m
WHERE r.code IN ('SUPER_ADMIN', 'ADMIN') AND m.code = 'ASSET_MANAGEMENT';