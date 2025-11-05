const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

(async () => {
  try {
    // Load config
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
    // Check if password column exists
    const [cols] = await connection.query("SHOW COLUMNS FROM users LIKE 'password'");
    if (!cols.length) {
      console.log('✅ password column does not exist (already dropped).');
      await connection.end();
      process.exit(0);
    }
    // Drop column if present
    await connection.query("ALTER TABLE users DROP COLUMN password");
    console.log('✅ password column dropped successfully!');
    await connection.end();
    process.exit(0);
  } catch (e) {
    console.error('❌ Could not drop password column:', e.message);
    process.exit(1);
  }
})();
