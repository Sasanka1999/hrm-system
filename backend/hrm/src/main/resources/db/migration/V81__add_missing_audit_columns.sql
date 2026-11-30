ALTER TABLE employee_fuel_settings ADD COLUMN created_by VARCHAR(255);
ALTER TABLE employee_fuel_settings ADD COLUMN updated_by VARCHAR(255);

ALTER TABLE vehicle_trips ADD COLUMN created_by VARCHAR(255);
ALTER TABLE vehicle_trips ADD COLUMN updated_by VARCHAR(255);

ALTER TABLE meter_readings ADD COLUMN created_by VARCHAR(255);
ALTER TABLE meter_readings ADD COLUMN updated_by VARCHAR(255);

ALTER TABLE company_fleet_settings ADD COLUMN created_by VARCHAR(255);
ALTER TABLE company_fleet_settings ADD COLUMN updated_by VARCHAR(255);