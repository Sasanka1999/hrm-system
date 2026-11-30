ALTER TABLE companies
    ADD COLUMN parent_company_id BIGINT NULL,
ADD CONSTRAINT fk_companies_parent FOREIGN KEY (parent_company_id) REFERENCES companies (id);