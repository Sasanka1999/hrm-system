-- role_permissions සහ user_permissions වලට is_deleted column එක එකතු කිරීම
ALTER TABLE role_permissions ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE user_permissions ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0;