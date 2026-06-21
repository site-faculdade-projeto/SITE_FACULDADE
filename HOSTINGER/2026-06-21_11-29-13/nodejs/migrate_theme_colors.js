const db = require('./database');

async function migrate() {
  try {
    console.log('Iniciando migração para theme_colors...');
    
    // Check if column exists
    const [columns] = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'site_settings' 
      AND COLUMN_NAME = 'theme_colors'
    `);

    if (columns.length === 0) {
      await db.query(`
        ALTER TABLE site_settings 
        ADD COLUMN theme_colors JSON DEFAULT NULL
      `);
      console.log('Coluna theme_colors adicionada com sucesso!');
    } else {
      console.log('Coluna theme_colors já existe.');
    }

    console.log('Migração concluída.');
    process.exit(0);
  } catch (error) {
    console.error('Erro na migração:', error);
    process.exit(1);
  }
}

migrate();
