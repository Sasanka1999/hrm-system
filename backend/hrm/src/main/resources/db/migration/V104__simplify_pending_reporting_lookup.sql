ALTER TABLE pending_employee_reporting_persons
    DROP INDEX idx_pending_reporting_lookup,
    DROP COLUMN reporting_company_code,
    ADD INDEX idx_pending_reporting_lookup (reporting_emp_no);