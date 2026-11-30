CREATE TABLE password_resets (
                                 id BIGINT NOT NULL AUTO_INCREMENT,
                                 user_id BIGINT NOT NULL,
                                 otp VARCHAR(10) NOT NULL,
                                 expiry_date DATETIME(6) NOT NULL,
                                 is_used TINYINT(1) NOT NULL DEFAULT 0,
                                 is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                                 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                 updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                 created_by BIGINT NULL,
                                 updated_by BIGINT NULL,
                                 PRIMARY KEY (id),
                                 CONSTRAINT fk_pwd_resets_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;