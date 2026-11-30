-- V72: Add missing audit columns to shifts table
ALTER TABLE shifts ADD COLUMN created_by VARCHAR(100) NULL;
ALTER TABLE shifts ADD COLUMN updated_by VARCHAR(100) NULL;