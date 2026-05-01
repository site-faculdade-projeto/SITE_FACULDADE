const db = require('./server/database.js');

async function run() {
    const [rows] = await db.query('DESCRIBE site_settings');
    const skip = ['id', 'created_at', 'updated_at'];
    const columns = rows.filter(r => !skip.includes(r.Field)).map(r => {
        let ddl = r.Type.toUpperCase();
        if (r.Null === 'NO') ddl += ' NOT NULL';
        else ddl += ' NULL';
        if (r.Default !== null) {
            ddl += " DEFAULT '" + r.Default + "'";
        }
        return `    { name: '${r.Field}', ddl: "${ddl}" }`;
    });
    console.log(columns.join(',\n'));
    process.exit(0);
}
run();