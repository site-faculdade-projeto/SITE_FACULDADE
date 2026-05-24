const db = require('./database');

async function migrateAdminPreferences() {
  try {
    console.log('Verificando/Criando coluna preferences em admin_users...');
    
    // Tenta adicionar a coluna. Se já existir, vai dar erro e pegamos no catch
    await db.query(`ALTER TABLE admin_users ADD COLUMN preferences JSON DEFAULT NULL`);
    console.log('Coluna preferences adicionada com sucesso.');
  } catch (error) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('A coluna preferences já existe na tabela admin_users.');
    } else {
      console.error('Erro ao adicionar coluna preferences:', error);
      process.exit(1);
    }
  }

  console.log('Migração concluída com sucesso!');
  process.exit(0);
}

migrateAdminPreferences();