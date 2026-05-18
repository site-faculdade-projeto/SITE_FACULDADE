const db = require('./database');

async function migrate() {
  try {
    const connection = await db.getConnection();
    console.log('Connected to database for banners migration...');

    const ensureColumn = async (table, column, definition) => {
      const [rows] = await connection.query(
        `SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column]
      );
      if (rows[0].count === 0) {
        await connection.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        console.log(`Column ${column} added to ${table}.`);
      } else {
        console.log(`Column ${column} already exists in ${table}.`);
      }
    };

    await ensureColumn('banners', 'media_type', "VARCHAR(20) DEFAULT 'image'");
    await ensureColumn('banners', 'video_url', 'VARCHAR(500)');
    await ensureColumn('banners', 'poster_url', 'VARCHAR(500)');
    await ensureColumn('banners', 'duration', 'INT');
    await ensureColumn('banners', 'mobile_image', 'VARCHAR(500)');

    console.log('Banners migration completed successfully.');
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
