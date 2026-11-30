CREATE TABLE device_commands (
                                 id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                 serial_number VARCHAR(50) NOT NULL,
                                 command VARCHAR(500) NOT NULL,
                                 is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);