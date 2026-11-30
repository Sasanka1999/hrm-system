-- ============================================================
-- V41: Overtime Approval Workflow & Menu
-- ============================================================

-- 1. Update Overtime Entries Table
ALTER TABLE overtime_entries
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
ADD COLUMN approver_id BIGINT,
ADD COLUMN approver_comment VARCHAR(500),
ADD COLUMN approved_at DATETIME,
ADD CONSTRAINT fk_ot_approver FOREIGN KEY (approver_id) REFERENCES employees(id);

-- 2. Add OT Approvals Menu
INSERT INTO menus (parent_id, code, name, route, icon, menu_type, sort_order)
SELECT p.id, 'OT_APPROVALS', 'OT Approvals', '/attendance/ot-approvals', 'clock', 'SCREEN', 5
FROM menus p
WHERE p.code = 'ATTENDANCE'
  AND NOT EXISTS (SELECT 1 FROM menus WHERE code = 'OT_APPROVALS');

-- 3. Grant Permissions (ADMIN & HR_EXECUTIVE)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 1
FROM roles r, menus m
WHERE r.code = 'ADMIN' AND m.code = 'OT_APPROVALS'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 1, 1, 0
FROM roles r, menus m
WHERE r.code = 'HR_EXECUTIVE' AND m.code = 'OT_APPROVALS'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);

-- Grant to EMPLOYEE (so they can see the menu, though they'll only see their own)
INSERT INTO role_permissions (role_id, menu_id, can_view, can_add, can_update, can_delete)
SELECT r.id, m.id, 1, 0, 0, 0
FROM roles r, menus m
WHERE r.code = 'EMPLOYEE' AND m.code = 'OT_APPROVALS'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.menu_id = m.id);