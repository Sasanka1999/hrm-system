CREATE TABLE users (
                       id                     BIGINT       NOT NULL AUTO_INCREMENT,
                       company_id             BIGINT       NOT NULL,
                       employee_id            BIGINT       NULL,
                       username               VARCHAR(60)  NOT NULL,
                       email                  VARCHAR(150) NOT NULL,
                       password_hash          VARCHAR(100) NOT NULL,
                       first_name             VARCHAR(80)  NULL,
                       last_name              VARCHAR(80)  NULL,
                       status                 VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
                       must_change_password   TINYINT(1)   NOT NULL DEFAULT 1,
                       last_login_at          DATETIME(6)  NULL,
                       failed_login_attempts  INT          NOT NULL DEFAULT 0,
                       locked_until           DATETIME(6)  NULL,
                       is_deleted             TINYINT(1)   NOT NULL DEFAULT 0,
                       created_at             DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                       updated_at             DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                       created_by             BIGINT       NULL,
                       updated_by             BIGINT       NULL,
                       PRIMARY KEY (id),
                       UNIQUE KEY uk_users_username (username),
                       UNIQUE KEY uk_users_email (email),
                       KEY idx_users_employee (employee_id),
                       CONSTRAINT fk_users_company FOREIGN KEY (company_id) REFERENCES companies (id)
) ENGINE = InnoDB;

CREATE TABLE roles (
                       id          BIGINT       NOT NULL AUTO_INCREMENT,
                       company_id  BIGINT       NOT NULL,
                       code        VARCHAR(50)  NOT NULL,
                       name        VARCHAR(100) NOT NULL,
                       description VARCHAR(255) NULL,
                       system_role TINYINT(1)   NOT NULL DEFAULT 0,
                       active      TINYINT(1)   NOT NULL DEFAULT 1,
                       is_deleted  TINYINT(1)   NOT NULL DEFAULT 0,
                       created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                       updated_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                       created_by  BIGINT       NULL,
                       updated_by  BIGINT       NULL,
                       PRIMARY KEY (id),
                       UNIQUE KEY uk_roles_company_code (company_id, code),
                       CONSTRAINT fk_roles_company FOREIGN KEY (company_id) REFERENCES companies (id)
) ENGINE = InnoDB;

CREATE TABLE menus (
                       id         BIGINT       NOT NULL AUTO_INCREMENT,
                       parent_id  BIGINT       NULL,
                       code       VARCHAR(80)  NOT NULL,
                       name       VARCHAR(150) NOT NULL,
                       route      VARCHAR(200) NULL,
                       icon       VARCHAR(60)  NULL,
                       menu_type  VARCHAR(20)  NOT NULL DEFAULT 'MENU',
                       sort_order INT          NOT NULL DEFAULT 0,
                       active     TINYINT(1)   NOT NULL DEFAULT 1,
                       is_deleted TINYINT(1)   NOT NULL DEFAULT 0,
                       created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                       updated_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                       created_by BIGINT       NULL,
                       updated_by BIGINT       NULL,
                       PRIMARY KEY (id),
                       UNIQUE KEY uk_menus_code (code),
                       CONSTRAINT fk_menus_parent FOREIGN KEY (parent_id) REFERENCES menus (id)
) ENGINE = InnoDB;

CREATE TABLE role_permissions (
                                  id         BIGINT     NOT NULL AUTO_INCREMENT,
                                  role_id    BIGINT     NOT NULL,
                                  menu_id    BIGINT     NOT NULL,
                                  can_view   TINYINT(1) NOT NULL DEFAULT 0,
                                  can_add    TINYINT(1) NOT NULL DEFAULT 0,
                                  can_update TINYINT(1) NOT NULL DEFAULT 0,
                                  can_delete TINYINT(1) NOT NULL DEFAULT 0,
                                  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                  created_by BIGINT     NULL,
                                  updated_by BIGINT     NULL,
                                  PRIMARY KEY (id),
                                  UNIQUE KEY uk_role_permissions_role_menu (role_id, menu_id),
                                  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
                                  CONSTRAINT fk_role_permissions_menu FOREIGN KEY (menu_id) REFERENCES menus (id)
) ENGINE = InnoDB;

CREATE TABLE user_roles (
                            user_id BIGINT NOT NULL,
                            role_id BIGINT NOT NULL,
                            PRIMARY KEY (user_id, role_id),
                            CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
                            CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE user_permissions (
                                  id         BIGINT     NOT NULL AUTO_INCREMENT,
                                  user_id    BIGINT     NOT NULL,
                                  menu_id    BIGINT     NOT NULL,
                                  can_view   TINYINT(1) NOT NULL DEFAULT 0,
                                  can_add    TINYINT(1) NOT NULL DEFAULT 0,
                                  can_update TINYINT(1) NOT NULL DEFAULT 0,
                                  can_delete TINYINT(1) NOT NULL DEFAULT 0,
                                  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                  created_by BIGINT     NULL,
                                  updated_by BIGINT     NULL,
                                  PRIMARY KEY (id),
                                  UNIQUE KEY uk_user_permissions_user_menu (user_id, menu_id),
                                  CONSTRAINT fk_user_permissions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
                                  CONSTRAINT fk_user_permissions_menu FOREIGN KEY (menu_id) REFERENCES menus (id)
) ENGINE = InnoDB;