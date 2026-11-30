ALTER TABLE attendance_devices ADD COLUMN company_id BIGINT;
ALTER TABLE attendance_devices ADD CONSTRAINT fk_device_company FOREIGN KEY (company_id) REFERENCES companies(id);
-- දැනට තියෙන devices ටික ඔයාගේ කම්පැනියට අදාළ කරන්න (අවශ්‍ය නම් පමණක්)
-- UPDATE attendance_devices SET company_id = 2 WHERE company_id IS NULL;