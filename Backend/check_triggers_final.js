const { pool } = require('./config/dbConfig');

async function checkTriggers() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    console.log('🔍 Checking triggers on answers table...');
    const [triggers] = await connection.query(
      "SHOW TRIGGERS WHERE `Table` = 'answers'"
    );
    
    console.log('\n📋 Found triggers:');
    console.table(triggers);
    
    if (triggers.length > 0) {
      console.log('\n📝 Trigger definitions:');
      for (const trigger of triggers) {
        const [createTrigger] = await connection.query(
          `SHOW CREATE TRIGGER ${trigger.Trigger}`
        );
        console.log(`\n${trigger.Trigger}:`);
        console.log(createTrigger[0]['SQL Original Statement']);
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking triggers:', error);
  } finally {
    if (connection) await connection.release();
    await pool.end();
  }
}

checkTriggers().catch(console.error);
