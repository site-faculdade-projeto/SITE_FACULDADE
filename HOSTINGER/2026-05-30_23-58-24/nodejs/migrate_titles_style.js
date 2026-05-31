const db = require('./database');

async function migrateTitlesStyle() {
  try {
    console.log('Iniciando migração de titles_style...');

    // Adiciona a coluna titles_style se não existir
    const [columns] = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'site_settings' 
      AND COLUMN_NAME = 'titles_style'
    `);

    if (columns.length === 0) {
      await db.query(`
        ALTER TABLE site_settings 
        ADD COLUMN titles_style JSON DEFAULT NULL
      `);
      console.log('Coluna titles_style adicionada com sucesso.');
    } else {
      console.log('Coluna titles_style já existe.');
    }

    console.log('Migração concluída.');
    process.exit(0);
  } catch (error) {
    console.error('Erro na migração:', error);
    process.exit(1);
  }
}

migrateTitlesStyle();
