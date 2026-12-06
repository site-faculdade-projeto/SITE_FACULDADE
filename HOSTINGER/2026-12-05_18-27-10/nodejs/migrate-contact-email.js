const db = require('./database');

async function migrate() {
  try {
    console.log('Iniciando migração para adicionar contact_email...');
    
    // Verificar se a coluna já existe
    const [columns] = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'site_settings' 
      AND COLUMN_NAME = 'contact_email'
    `);

    if (columns.length === 0) {
      await db.query(`
        ALTER TABLE site_settings 
        ADD COLUMN contact_email VARCHAR(255) DEFAULT 'contato@Artesão Conectado.com.br' AFTER site_name
      `);
      console.log('Coluna contact_email adicionada com sucesso.');
    } else {
      console.log('Coluna contact_email já existe.');
    }

    console.log('Migração concluída.');
    process.exit(0);
  } catch (error) {
    console.error('Erro na migração:', error);
    process.exit(1);
  }
}

migrate();
