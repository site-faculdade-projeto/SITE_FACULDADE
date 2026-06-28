const db = require('./database');

async function migrateFeedback() {
  const connection = await db.getConnection();
  try {
    console.log('Iniciando migração de feedback...');

    // 1. Adicionar colunas de contador na tabela product_answers
    try {
      await connection.query(`ALTER TABLE product_answers ADD COLUMN helpful_up_count INT DEFAULT 0`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
    }
    try {
      await connection.query(`ALTER TABLE product_answers ADD COLUMN helpful_down_count INT DEFAULT 0`);
    } catch (e) {
      if (e.code !== 'ER_DUP_FIELDNAME') throw e;
    }
    console.log('Colunas de contador adicionadas a product_answers.');

    // 2. Criar tabela answer_feedbacks
    await connection.query(`
      CREATE TABLE IF NOT EXISTS answer_feedbacks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        answer_id INT NOT NULL,
        user_id INT NOT NULL,
        vote ENUM('UP', 'DOWN') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_answer (answer_id, user_id),
        FOREIGN KEY (answer_id) REFERENCES product_answers(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Tabela answer_feedbacks criada.');

    console.log('Migração concluída com sucesso!');
  } catch (error) {
    console.error('Erro na migração:', error);
  } finally {
    connection.release();
    process.exit();
  }
}

migrateFeedback();
