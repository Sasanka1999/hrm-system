CREATE TABLE holidays (
                          id BIGINT NOT NULL AUTO_INCREMENT,
                          holiday_date DATE NOT NULL,
                          name VARCHAR(150) NOT NULL,
                          holiday_type VARCHAR(30) NOT NULL DEFAULT 'PUBLIC',
                          is_deleted TINYINT(1) NOT NULL DEFAULT 0,
                          created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                          updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                          created_by BIGINT NULL,
                          updated_by BIGINT NULL,
                          PRIMARY KEY (id),
                          UNIQUE KEY uk_holiday_date (holiday_date)
) ENGINE=InnoDB;

-- උදාහරණයකට 2026 පෝය දවස් කීපයක්
INSERT INTO holidays (holiday_date, name, holiday_type) VALUES
                                                            ('2026-01-03', 'Duruthu Full Moon Poya', 'POYA'),
                                                            ('2026-02-01', 'Navam Full Moon Poya', 'POYA'),
                                                            ('2026-03-03', 'Medin Full Moon Poya', 'POYA'),
                                                            ('2026-04-01', 'Bak Full Moon Poya', 'POYA'),
                                                            ('2026-04-13', 'Day Prior to Sinhala & Tamil New Year', 'PUBLIC'),
                                                            ('2026-04-14', 'Sinhala & Tamil New Year', 'PUBLIC'),
                                                            ('2026-05-01', 'May Day / Vesak Full Moon Poya', 'PUBLIC');
-- (Vesak එක May Day එක්කම දාන්න, වෙනම දාන්න එපා)