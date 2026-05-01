const db = require('./database');

async function migrate() {
  try {
    const connection = await db.getConnection();
    console.log('Connected to database for user verification migration...');

    // Add verification columns to users table
    await connection.query(`
      ALTER TABLE users
      ADD COLUMN verification_code VARCHAR(10) NULL,
      ADD COLUMN verification_code_expires_at TIMESTAMP NULL
    `);

    console.log('User verification migration completed successfully.');
    connection.release();
    process.exit(0);
  } catch (error) {
    // Ignore error if columns already exist (simple check)
    if (error.code === 'ER_DUP_FIELDNAME') {
        console.log('Columns already exist, skipping.');
        process.exit(0);
    }
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
