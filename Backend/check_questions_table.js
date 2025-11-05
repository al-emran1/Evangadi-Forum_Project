const { pool } = require('./config/dbConfig');

async function checkTable() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Check questions table structure
    console.log('\n🔍 Checking questions table structure...');
    const [columns] = await connection.query('SHOW COLUMNS FROM questions');
    console.log('Questions table columns:');
    console.table(columns.map(col => ({
      Field: col.Field,
      Type: col.Type,
      Null: col.Null,
      Key: col.Key,
      Default: col.Default,
      Extra: col.Extra
    })));

    // Get a sample question to see the actual structure
    console.log('\n🔍 Sample question data:');
    const [questions] = await connection.query('SELECT * FROM questions LIMIT 1');
    console.log(questions[0]);

  } catch (error) {
    console.error('❌ Error checking questions table:', error);
  } finally {
    if (connection) await connection.release();
    await pool.end();
    process.exit();
  }
}

checkTable();
