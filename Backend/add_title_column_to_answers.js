const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

(async () => {
  try {
    const configPath = path.resolve(__dirname, 'dbconfig.json');
    if (!fs.existsSync(configPath)) throw new Error('dbconfig.json not found');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      database: config.database,
      port: config.port,
      multipleStatements: true
    });
    const [cols] = await connection.query('SHOW FIELDS FROM answers');
    const hasTitle = cols.some(col => col.Field === 'title');
    if (hasTitle) {
      console.log('✅ title column already exists in answers table.');
      await connection.end();
      process.exit(0);
    }
    await connection.query("ALTER TABLE answers ADD COLUMN title VARCHAR(255) NULL AFTER userid");
    console.log('✅ title column added to answers table!');
    await connection.end();
    process.exit(0);
  } catch (e) {
    console.error('❌ Could not add title column:', e.message);
    process.exit(1);
  }
})();
