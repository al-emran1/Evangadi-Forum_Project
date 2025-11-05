const { pool } = require('./config/dbConfig');

async function checkAnswersTable() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Check answers table structure
    console.log('\n🔍 Checking answers table structure...');
    const [columns] = await connection.query('SHOW COLUMNS FROM answers');
    console.log('Answers table columns:');
    console.table(columns.map(col => ({
      Field: col.Field,
      Type: col.Type,
      Null: col.Null,
      Key: col.Key,
      Default: col.Default,
      Extra: col.Extra
    })));

    // Get a sample answer to see the actual structure
    console.log('\n🔍 Sample answer data:');
    const [answers] = await connection.query('SELECT * FROM answers LIMIT 1');
    console.log(answers[0]);

  } catch (error) {
    console.error('❌ Error checking answers table:', error);
  } finally {
    if (connection) await connection.release();
    await pool.end();
    process.exit();
  }
}

checkAnswersTable();
