-- ============================================================
-- V31: Employee Documents table
-- ============================================================
CREATE TABLE employee_documents (
                                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                    employee_id BIGINT NOT NULL,
                                    document_type VARCHAR(50) NOT NULL,
                                    document_name VARCHAR(200) NOT NULL,
                                    file_url VARCHAR(500) NOT NULL,
                                    file_name VARCHAR(255),
                                    file_size BIGINT,
                                    content_type VARCHAR(100),
                                    expiry_date DATE,
                                    verified BOOLEAN NOT NULL DEFAULT FALSE,
                                    verified_by VARCHAR(100),
                                    verified_at DATETIME,
                                    notes VARCHAR(500),
                                    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
                                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                    created_by VARCHAR(100),
                                    updated_by VARCHAR(100),
                                    CONSTRAINT fk_documents_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
                                    INDEX idx_emp_docs_emp (employee_id),
                                    INDEX idx_emp_docs_type (document_type),
                                    INDEX idx_emp_docs_verified (verified)
);