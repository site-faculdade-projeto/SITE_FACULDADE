const db = require('./database');

async function migrateAddresses() {
  try {
    console.log('Migrating addresses table...');
    
    // Check if recipient column exists
    const [columns] = await db.query("SHOW COLUMNS FROM addresses LIKE 'recipient'");
    
    if (columns.length === 0) {
      console.log('Adding recipient column...');
      await db.query("ALTER TABLE addresses ADD COLUMN recipient VARCHAR(100)");
      console.log('Recipient column added.');
    } else {
      console.log('Recipient column already exists.');
    }

    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrateAddresses();