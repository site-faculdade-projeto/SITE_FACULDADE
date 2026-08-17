const mysql = require('mysql2/promise');
require('dotenv').config({ path: 'server/.env' });

(async () => {
    try {
        const db = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        // 1. Create shipping_packages table
        await db.query(`
            CREATE TABLE IF NOT EXISTS shipping_packages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                type VARCHAR(50) NOT NULL,
                length DECIMAL(10,2) NOT NULL,
                width DECIMAL(10,2) NOT NULL,
                height DECIMAL(10,2) NOT NULL,
                max_weight DECIMAL(10,3) NOT NULL,
                package_weight DECIMAL(10,3) NOT NULL,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // 2. Insert initial package types if table is empty
        const [rows] = await db.query('SELECT COUNT(*) as count FROM shipping_packages');
        if (rows[0].count === 0) {
            await db.query(`
                INSERT INTO shipping_packages (name, type, length, width, height, max_weight, package_weight)
                VALUES 
                ('Envelope P', 'envelope', 20, 15, 5, 0.5, 0.01),
                ('Envelope M', 'envelope', 25, 20, 8, 1, 0.015),
                ('Caixa P', 'caixa', 25, 20, 10, 2, 0.08),
                ('Caixa M', 'caixa', 35, 25, 15, 5, 0.12)
            `);
        }

        // 3. Add packaging_type to products table if it doesn't exist
        try {
            await db.query(`ALTER TABLE products ADD COLUMN packaging_type VARCHAR(50) DEFAULT 'envelope'`);
        } catch (err) {
            // Ignore error if column already exists (ER_DUP_FIELDNAME)
            if (err.code !== 'ER_DUP_FIELDNAME') {
                throw err;
            }
        }

        console.log('Database updated successfully for packaging system.');
        await db.end();
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
