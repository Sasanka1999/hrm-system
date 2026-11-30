-- ============================================================
-- V45: Attendance Devices Table
-- ============================================================
CREATE TABLE attendance_devices (
                                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                    serial_number VARCHAR(50) NOT NULL UNIQUE,
                                    name VARCHAR(100) NOT NULL,
                                    location VARCHAR(150),
                                    last_ping_time DATETIME, -- Device එක Online ද කියලා බලන්න මේක පාවිච්චි කරනවා
                                    ip_address VARCHAR(50),
                                    is_active BOOLEAN NOT NULL DEFAULT TRUE,
                                    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);