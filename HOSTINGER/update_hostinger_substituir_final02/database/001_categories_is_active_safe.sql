-- Execute este script apenas se necessario.
-- Garante suporte para categoria interna (apenas admin) via coluna categories.is_active.
-- Compatível com MySQL/MariaDB sem depender de "ADD COLUMN IF NOT EXISTS".

SET @column_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'categories'
    AND COLUMN_NAME = 'is_active'
);

SET @sql := IF(
  @column_exists = 0,
  'ALTER TABLE categories ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE categories SET is_active = 1 WHERE is_active IS NULL;
