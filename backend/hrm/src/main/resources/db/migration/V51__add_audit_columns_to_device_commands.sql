-- device_commands table එකට අඩුවෙන් තියෙන audit columns එකතු කිරීම
ALTER TABLE device_commands
    ADD COLUMN created_by BIGINT NULL,
ADD COLUMN updated_by BIGINT NULL;