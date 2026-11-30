CREATE TABLE fuel_prices (
                             id BIGINT AUTO_INCREMENT PRIMARY KEY,
                             fuel_type VARCHAR(20) NOT NULL,
                             price_per_liter DECIMAL(10, 2) NOT NULL,
                             effective_date DATE NOT NULL,
                             created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                             updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                             is_deleted BOOLEAN DEFAULT FALSE
);

ALTER TABLE employee_fuel_settings ADD COLUMN payment_day INT DEFAULT 0;