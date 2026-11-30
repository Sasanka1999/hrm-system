CREATE TABLE employee_device_mappings (
                                          id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                          employee_id BIGINT NOT NULL,
                                          device_id BIGINT NOT NULL,
                                          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                          created_by BIGINT NULL,
                                          updated_by BIGINT NULL,
                                          is_deleted BOOLEAN DEFAULT FALSE,
                                          CONSTRAINT fk_mapping_emp FOREIGN KEY (employee_id) REFERENCES employees(id),
                                          CONSTRAINT fk_mapping_dev FOREIGN KEY (device_id) REFERENCES attendance_devices(id),
                                          CONSTRAINT uc_emp_dev UNIQUE (employee_id, device_id)
);