-- V55: Extended address fields + reporting person for bulk upload
ALTER TABLE employees
    ADD COLUMN district VARCHAR(100) NULL AFTER city,
    ADD COLUMN province VARCHAR(100) NULL AFTER district,
    ADD COLUMN postal_code VARCHAR(20) NULL AFTER province,
    ADD COLUMN country VARCHAR(100) NOT NULL DEFAULT 'Sri Lanka' AFTER postal_code;