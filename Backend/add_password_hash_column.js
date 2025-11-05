const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

(async () => {
  try {
    // Load config
    const configPath = path.resolve(__dirname, 'dbconfig.json');
    if (!fs.existsSync(configPath)) throw new Error('dbconfig.json not found');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    // Connect
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      database: config.database,
      port: config.port,
      multipleStatements: true
    });
    // Check if password_hash already exists
    const [cols] = await connection.query("SHOW COLUMNS FROM users LIKE 'password_hash'");
    if (cols.length) {
      console.log('✅ password_hash column already exists.');
      await connection.end();
      process.exit(0);
    }
    await connection.query("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL AFTER email");
    console.log('✅ password_hash column added successfully!');
    await connection.end();
    process.exit(0);
  } catch (e) {
    console.error('❌ Could not add password_hash column:', e.message);
    process.exit(1);
  }
})();
