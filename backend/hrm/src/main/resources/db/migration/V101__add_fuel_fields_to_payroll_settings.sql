ALTER TABLE company_payroll_settings
    ADD COLUMN petrol_price DECIMAL(10, 2) DEFAULT 0.00,
    ADD COLUMN diesel_price DECIMAL(10, 2) DEFAULT 0.00,
    ADD COLUMN fuel_payment_day INT DEFAULT 25;