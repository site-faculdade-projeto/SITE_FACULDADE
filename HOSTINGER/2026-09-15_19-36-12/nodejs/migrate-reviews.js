const db = require('./database');

async function migrateReviews() {
    console.log('Starting Reviews Migration...');
    let connection;
    try {
        connection = await db.getConnection();
        
        // 1. Create product_reviews table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS product_reviews (
                id INT AUTO_INCREMENT PRIMARY KEY,
                product_id INT NOT NULL,
                user_id INT NOT NULL,
                order_id INT NOT NULL,
                rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
                title VARCHAR(255),
                comment TEXT,
                status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
                is_verified BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products(id),
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (order_id) REFERENCES orders(id),
                UNIQUE KEY unique_review (product_id, user_id, order_id)
            )
        `);
        console.log('Table product_reviews created or already exists.');

        // 2. Create review_media table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS review_media (
                id INT AUTO_INCREMENT PRIMARY KEY,
                review_id INT NOT NULL,
                type ENUM('IMAGE', 'VIDEO') NOT NULL,
                url VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (review_id) REFERENCES product_reviews(id) ON DELETE CASCADE
            )
        `);
        console.log('Table review_media created or already exists.');

        // 3. Create review_logs table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS review_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                review_id INT NOT NULL,
                action ENUM('CREATE', 'APPROVE', 'REJECT', 'UPDATE', 'DELETE_REQUEST') NOT NULL,
                actor ENUM('USER', 'ADMIN') NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (review_id) REFERENCES product_reviews(id) ON DELETE CASCADE
            )
        `);
        console.log('Table review_logs created or already exists.');

        // 4. Add rating columns to products table if they don't exist
        const [columns] = await connection.query('SHOW COLUMNS FROM products');
        const columnNames = columns.map(c => c.Field);

        if (!columnNames.includes('rating_avg')) {
            await connection.query('ALTER TABLE products ADD COLUMN rating_avg DECIMAL(3,2) DEFAULT 0.00');
            console.log('Column rating_avg added to products.');
        }

        if (!columnNames.includes('rating_count')) {
            await connection.query('ALTER TABLE products ADD COLUMN rating_count INT DEFAULT 0');
            console.log('Column rating_count added to products.');
        }

        console.log('Reviews Migration completed successfully!');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        if (connection) connection.release();
        process.exit();
    }
}

migrateReviews();
