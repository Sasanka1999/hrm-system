-- ============================================================
-- V48: Add Address fields to Employees
-- ============================================================
ALTER TABLE employees
    ADD COLUMN address_line1 VARCHAR(255),
ADD COLUMN address_line2 VARCHAR(255),
ADD COLUMN city VARCHAR(100);