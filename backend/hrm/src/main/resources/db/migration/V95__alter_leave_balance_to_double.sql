-- Short Leave (උදා: පැය 2ක්) 0.5 වගේ අගයක් කපන්න නම් දවස් ගණන Double කරන්න ඕනේ
ALTER TABLE leave_balances MODIFY COLUMN total_days DOUBLE NOT NULL;
ALTER TABLE leave_balances MODIFY COLUMN used_days DOUBLE NOT NULL;