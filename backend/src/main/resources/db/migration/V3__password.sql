ALTER TABLE usuario ADD COLUMN password_hash VARCHAR(100) NULL;

UPDATE usuario SET password_hash = '$2a$10$TEfhMgIbBLwNDbV/q2dp1uMsVMa/p9cbCrYyXkKXSB6Ef0p.6dcDC';