const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server', '.env') });

async function updateSchema() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'siteBela Amori'
    });

    try {
        console.log('Iniciando atualização do esquema para arquivamento profissional...');

        const [columns] = await connection.query('SHOW COLUMNS FROM orders');
        const columnNames = columns.map(c => c.Field);

        const columnsToAdd = [
            { name: 'deleted_at', type: 'TIMESTAMP NULL' },
            { name: 'deleted_by', type: "ENUM('SYSTEM', 'ADMIN') NULL" },
            { name: 'delete_reason_code', type: 'VARCHAR(50) NULL' },
            { name: 'is_archived', type: 'BOOLEAN DEFAULT FALSE' },
            { name: 'archived_at', type: 'TIMESTAMP NULL' },
            { name: 'is_test', type: 'BOOLEAN DEFAULT FALSE' }
        ];

        for (const col of columnsToAdd) {
            if (!columnNames.includes(col.name)) {
                console.log(`Adicionando coluna ${col.name}...`);
                await connection.query(`ALTER TABLE orders ADD COLUMN ${col.name} ${col.type}`);
            } else {
                console.log(`Coluna ${col.name} já existe.`);
            }
        }

        // 2. Criar tabela order_deletions
        await connection.query(`
            CREATE TABLE IF NOT EXISTS order_deletions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                requested_by ENUM('ADMIN', 'SYSTEM') NOT NULL,
                reason_code VARCHAR(50) NOT NULL,
                reason_text TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id)
            )
        `);
        console.log('Tabela order_deletions verificada/criada.');

        console.log('Esquema atualizado com sucesso!');
    } catch (error) {
        console.error('Erro ao atualizar esquema:', error);
    } finally {
        await connection.end();
    }
}

updateSchema();
