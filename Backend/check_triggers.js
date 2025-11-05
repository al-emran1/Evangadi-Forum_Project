const { pool } = require('./config/dbConfig');

async function checkTriggers() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Check all triggers in the database
    console.log('\n🔍 Checking database triggers...');
    const [triggers] = await connection.query('SHOW TRIGGERS');
    console.log('Database triggers:');
    console.table(triggers);

    // Check for any triggers on the answers table
    const [answerTriggers] = await connection.query(
      "SHOW TRIGGERS WHERE `Table` = 'answers'"
    );
    
    if (answerTriggers.length > 0) {
      console.log('\n🔧 Triggers on answers table:');
      console.table(answerTriggers);
      
      // Show the definition of each trigger
      for (const trigger of answerTriggers) {
        console.log(`\n📝 Trigger definition for ${trigger.Trigger}:`);
        const [createTrigger] = await connection.query(
          `SHOW CREATE TRIGGER ${trigger.Trigger}`
        );
        console.log(createTrigger[0]['SQL Original Statement']);
      }
    } else {
      console.log('\nℹ️ No triggers found on answers table');
    }

  } catch (error) {
    console.error('❌ Error checking triggers:', error);
  } finally {
    if (connection) await connection.release();
    await pool.end();
    process.exit();
  }
}

checkTriggers();
