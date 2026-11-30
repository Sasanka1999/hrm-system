-- 1. Employee Bank Details
CREATE TABLE employee_bank_details (
                                       id BIGINT NOT NULL AUTO_INCREMENT,
                                       employee_id BIGINT NOT NULL,
                                       bank_name VARCHAR(100) NOT NULL,
                                       branch_name VARCHAR(100) NOT NULL,
                                       account_number VARCHAR(50) NOT NULL,
                                       account_holder_name VARCHAR(150) NOT NULL,
                                       is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                       created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                       updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                       created_by BIGINT NULL,
                                       updated_by BIGINT NULL,
                                       PRIMARY KEY (id),
                                       CONSTRAINT fk_bank_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;

-- 2. Employee Emergency Contacts
CREATE TABLE employee_emergency_contacts (
                                             id BIGINT NOT NULL AUTO_INCREMENT,
                                             employee_id BIGINT NOT NULL,
                                             contact_name VARCHAR(150) NOT NULL,
                                             relationship VARCHAR(50) NOT NULL,
                                             phone_number VARCHAR(30) NOT NULL,
                                             address VARCHAR(255) NULL,
                                             is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                             created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                             updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                             created_by BIGINT NULL,
                                             updated_by BIGINT NULL,
                                             PRIMARY KEY (id),
                                             CONSTRAINT fk_emergency_employee FOREIGN KEY (employee_id) REFERENCES employees (id)
) ENGINE=InnoDB;