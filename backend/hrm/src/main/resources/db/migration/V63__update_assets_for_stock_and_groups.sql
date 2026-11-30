ALTER TABLE assets
    ADD COLUMN total_quantity INT NOT NULL DEFAULT 1,
    ADD COLUMN available_quantity INT NOT NULL DEFAULT 1,
    ADD COLUMN is_group_asset BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE asset_assignments
    ADD COLUMN quantity_taken INT NOT NULL DEFAULT 1;