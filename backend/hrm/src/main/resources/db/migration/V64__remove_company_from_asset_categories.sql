-- Drop foreign key constraint first
ALTER TABLE asset_categories DROP FOREIGN KEY fk_asset_category_company;
-- Drop the column
ALTER TABLE asset_categories DROP COLUMN company_id;