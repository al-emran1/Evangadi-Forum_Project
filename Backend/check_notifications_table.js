const { pool } = require('./config/dbConfig');

async function checkNotificationsTable() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Check notifications table structure
    console.log('\n🔍 Checking notifications table structure...');
    const [columns] = await connection.query('SHOW COLUMNS FROM notifications');
    console.log('Notifications table columns:');
    console.table(columns.map(col => ({
      Field: col.Field,
      Type: col.Type,
      Null: col.Null,
      Key: col.Key,
      Default: col.Default,
      Extra: col.Extra
    })));

    // Get a sample notification to see the actual structure
    console.log('\n🔍 Sample notification data:');
    const [notifications] = await connection.query('SELECT * FROM notifications LIMIT 1');
    console.log(notifications[0]);

  } catch (error) {
    console.error('❌ Error checking notifications table:', error);
  } finally {
    if (connection) await connection.release();
    await pool.end();
    process.exit();
  }
}

checkNotificationsTable();
