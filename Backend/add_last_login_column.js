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
    const [cols] = await connection.query("SHOW COLUMNS FROM users LIKE 'last_login'");
    if (cols.length) {
      console.log('✅ last_login column already exists.');
      await connection.end();
      process.exit(0);
    }
    await connection.query("ALTER TABLE users ADD COLUMN last_login TIMESTAMP NULL AFTER updatedAt");
    console.log('✅ last_login column added successfully!');
    await connection.end();
    process.exit(0);
  } catch (e) {
    console.error('❌ Could not add last_login column:', e.message);
    process.exit(1);
  }
})();
