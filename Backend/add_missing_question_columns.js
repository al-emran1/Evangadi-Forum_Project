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
    const expected = [
      {name: 'questionid', def: "ADD COLUMN questionid VARCHAR(255) PRIMARY KEY FIRST"},
      {name: 'userid', def: "ADD COLUMN userid INT NOT NULL AFTER questionid"},
      {name: 'title', def: "ADD COLUMN title VARCHAR(500) NOT NULL AFTER userid"},
      {name: 'description', def: "ADD COLUMN description TEXT NOT NULL AFTER title"},
      {name: 'tag', def: "ADD COLUMN tag VARCHAR(100) DEFAULT 'General' AFTER description"},
      {name: 'view_count', def: "ADD COLUMN view_count INT DEFAULT 0 AFTER tag"},
      {name: 'is_resolved', def: "ADD COLUMN is_resolved BOOLEAN DEFAULT FALSE AFTER view_count"},
      {name: 'createdAt', def: "ADD COLUMN createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER is_resolved"},
      {name: 'updatedAt', def: "ADD COLUMN updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER createdAt"}
    ];
    const [cols] = await connection.query('SHOW FIELDS FROM questions');
    const colNames = cols.map(x => x.Field);
    for (const col of expected) {
      if (!colNames.includes(col.name)) {
        const sql = `ALTER TABLE questions ${col.def}`;
        await connection.query(sql);
        console.log(`✅ Added missing column: ${col.name}`);
      } else {
        console.log(`✅ Column exists: ${col.name}`);
      }
    }
    await connection.end();
    process.exit(0);
  } catch (e) {
    console.error('❌ Issue fixing columns:', e.message);
    process.exit(1);
  }
})();
