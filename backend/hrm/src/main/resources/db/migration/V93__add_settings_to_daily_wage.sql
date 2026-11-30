ALTER TABLE daily_wage_settings
    ADD COLUMN ot_grace_minutes INT NOT NULL DEFAULT 20,
ADD COLUMN default_break_minutes INT NOT NULL DEFAULT 60;