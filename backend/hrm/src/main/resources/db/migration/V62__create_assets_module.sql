CREATE TABLE asset_categories (
                                  id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                  company_id BIGINT NOT NULL,
                                  name VARCHAR(100) NOT NULL,
                                  description VARCHAR(255) NULL,
                                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                  created_by BIGINT NULL,
                                  updated_by BIGINT NULL,
                                  is_deleted BOOLEAN DEFAULT FALSE,
                                  CONSTRAINT fk_asset_category_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

CREATE TABLE assets (
                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                        company_id BIGINT NOT NULL,
                        category_id BIGINT NOT NULL,
                        asset_name VARCHAR(150) NOT NULL,
                        serial_number VARCHAR(100) UNIQUE NOT NULL,
                        status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, ASSIGNED, MAINTENANCE, RETIRED
                        purchase_date DATE NULL,
                        notes TEXT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        created_by BIGINT NULL,
                        updated_by BIGINT NULL,
                        is_deleted BOOLEAN DEFAULT FALSE,
                        CONSTRAINT fk_asset_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
                        CONSTRAINT fk_asset_category FOREIGN KEY (category_id) REFERENCES asset_categories(id) ON DELETE CASCADE
);

CREATE TABLE asset_assignments (
                                   id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                   asset_id BIGINT NOT NULL,
                                   employee_id BIGINT NOT NULL,
                                   assigned_date DATE NOT NULL,
                                   returned_date DATE NULL,
                                   status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, RETURNED
                                   notes TEXT NULL,
                                   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                   updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                   created_by BIGINT NULL,
                                   updated_by BIGINT NULL,
                                   is_deleted BOOLEAN DEFAULT FALSE,
                                   CONSTRAINT fk_assignment_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
                                   CONSTRAINT fk_assignment_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);