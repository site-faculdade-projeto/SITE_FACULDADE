const db = require('./database');
const { ensureAdminAccessControlTable } = require('./services/adminPermissionsService');

async function migrateAdminAccessControl() {
  try {
    console.log('Iniciando migration de admin_access_control...');
    await ensureAdminAccessControlTable(db);
    console.log('Tabela admin_access_control verificada/criada com sucesso.');
  } catch (error) {
    console.error('Falha ao migrar admin_access_control:', error);
    process.exitCode = 1;
  } finally {
    try {
      await db.end();
    } catch (_error) {
      // Ignora erro de encerramento do pool.
    }
  }
}

migrateAdminAccessControl();
