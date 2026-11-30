-- 1. Employee Fuel Settings Table
CREATE TABLE employee_fuel_settings (
                                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                        employee_id BIGINT NOT NULL UNIQUE,
                                        allowance_type VARCHAR(30) NOT NULL, -- FIXED, DISTANCE
                                        fixed_amount DECIMAL(10,2) DEFAULT 0.00,
                                        rate_per_km DECIMAL(10,2) DEFAULT 0.00,
                                        max_monthly_limit DECIMAL(10,2) DEFAULT 0.00,
                                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                        CONSTRAINT fk_fuel_settings_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- 2. Vehicle Trips Table (Track start and end locations)
CREATE TABLE vehicle_trips (
                               id BIGINT AUTO_INCREMENT PRIMARY KEY,
                               employee_id BIGINT NOT NULL,
                               start_lat DECIMAL(10,8) NOT NULL,
                               start_lng DECIMAL(11,8) NOT NULL,
                               end_lat DECIMAL(10,8),
                               end_lng DECIMAL(11,8),
                               distance_km DECIMAL(10,2) DEFAULT 0.00,
                               reason VARCHAR(255) NOT NULL,
                               status VARCHAR(30) NOT NULL, -- ONGOING, COMPLETED, CANCELLED
                               start_time TIMESTAMP NOT NULL,
                               end_time TIMESTAMP,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                               CONSTRAINT fk_trip_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- 3. Meter Readings Table (Daily Odometer)
CREATE TABLE meter_readings (
                                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                employee_id BIGINT NOT NULL,
                                reading_date DATE NOT NULL,
                                odometer_value DECIMAL(12,2) NOT NULL,
                                photo_url VARCHAR(255),
                                is_ai_verified BOOLEAN DEFAULT FALSE,
                                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                CONSTRAINT fk_meter_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

-- 4. Company Fleet Settings (To handle different payment days)
CREATE TABLE company_fleet_settings (
                                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                        company_id BIGINT NOT NULL UNIQUE,
                                        fuel_payment_day INT DEFAULT 25, -- Day of the month to pay fuel allowance
                                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                        CONSTRAINT fk_fleet_settings_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);