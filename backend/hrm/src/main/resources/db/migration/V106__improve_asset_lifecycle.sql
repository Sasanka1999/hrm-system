ALTER TABLE assets
    ADD COLUMN maintenance_quantity INT NOT NULL DEFAULT 0,
    ADD COLUMN lost_quantity INT NOT NULL DEFAULT 0;

ALTER TABLE asset_assignments
    ADD COLUMN return_condition VARCHAR(20) NULL,
    ADD COLUMN return_remarks TEXT NULL,
    ADD COLUMN transferred_to_employee_id BIGINT NULL,
    ADD COLUMN transferred_date DATE NULL,
    ADD CONSTRAINT fk_assignment_transfer_employee
        FOREIGN KEY (transferred_to_employee_id)
        REFERENCES employees(id);
