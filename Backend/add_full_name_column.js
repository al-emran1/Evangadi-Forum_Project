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
    // Check if full_name already exists
    const [cols] = await connection.query("SHOW COLUMNS FROM users LIKE 'full_name'");
    if (cols.length) {
      console.log('✅ full_name column already exists.');
      await connection.end();
      process.exit(0);
    }
    // Add column if missing
    await connection.query("ALTER TABLE users ADD COLUMN full_name VARCHAR(100) AFTER password_hash");
    console.log('✅ full_name column added successfully!');
    await connection.end();
    process.exit(0);
  } catch (e) {
    console.error('❌ Could not add full_name column:', e.message);
    process.exit(1);
  }
})();
