-- VehicleTrip එකට Approvals සහ Vehicle details
ALTER TABLE vehicle_trips
    ADD COLUMN approval_status VARCHAR(20) DEFAULT 'PENDING',
ADD COLUMN trip_type VARCHAR(20) DEFAULT 'PERSONAL',
ADD COLUMN vehicle_no VARCHAR(50),
ADD COLUMN approved_by BIGINT,
ADD COLUMN approved_at DATETIME,
ADD CONSTRAINT fk_trip_approved_by FOREIGN KEY (approved_by) REFERENCES employees(id);

-- EmployeeFuelSetting එකට Quota සහ Vehicle details
ALTER TABLE employee_fuel_settings
    ADD COLUMN fuel_quota_liters DECIMAL(10,2) DEFAULT 0,
ADD COLUMN km_per_liter DECIMAL(10,2) DEFAULT 0,
ADD COLUMN vehicle_type VARCHAR(20) DEFAULT 'PERSONAL',
ADD COLUMN assigned_vehicle_no VARCHAR(50);

-- Extra Fuel Claims Table එක
CREATE TABLE fuel_claims (
                             id BIGINT AUTO_INCREMENT PRIMARY KEY,
                             employee_id BIGINT NOT NULL,
                             claim_date DATE NOT NULL,
                             amount DECIMAL(10,2) NOT NULL,
                             reason VARCHAR(500) NOT NULL,
                             document_url VARCHAR(255),
                             status VARCHAR(20) DEFAULT 'PENDING',
                             approved_by BIGINT,
                             approved_at DATETIME,
                             created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                             updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                             FOREIGN KEY (employee_id) REFERENCES employees(id),
                             FOREIGN KEY (approved_by) REFERENCES employees(id)
);