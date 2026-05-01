const db = require('./database');

async function migrateWallet() {
  console.log('Starting Wallet migration...');

  try {
    // 1. Create user_wallets table
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_wallets (
        user_id INT PRIMARY KEY,
        balance_available DECIMAL(10, 2) DEFAULT 0.00,
        balance_pending DECIMAL(10, 2) DEFAULT 0.00,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Checked/Created user_wallets table');

    // 2. Create wallet_transactions table
    await db.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        order_id INT,
        type ENUM('CREDIT', 'DEBIT', 'EXPIRE') NOT NULL,
        origin VARCHAR(50) DEFAULT 'CASHBACK',
        amount DECIMAL(10, 2) NOT NULL,
        status ENUM('PENDING', 'AVAILABLE', 'USED', 'EXPIRED') NOT NULL,
        expires_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
      )
    `);
    console.log('Checked/Created wallet_transactions table');

    // 3. Initialize wallets for existing users who don't have one
    const [users] = await db.query('SELECT id FROM users');
    for (const user of users) {
      await db.query(`
        INSERT IGNORE INTO user_wallets (user_id, balance_available, balance_pending)
        VALUES (?, 0.00, 0.00)
      `, [user.id]);
    }
    console.log(`Initialized wallets for ${users.length} users`);

    console.log('Wallet migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrateWallet();
