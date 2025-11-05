const { pool } = require('./config/dbConfig');

async function debugTableStructure() {
  try {
    // Check answers table structure
    const [answersFields] = await pool.query("SHOW COLUMNS FROM answers");
    console.log('\n📋 Answers table structure:');
    console.table(answersFields);

    // Check questions table structure
    const [questionsFields] = await pool.query("SHOW COLUMNS FROM questions");
    console.log('\n📋 Questions table structure:');
    console.table(questionsFields);

    // Check if there are any triggers or views that might be causing issues
    const [triggers] = await pool.query("SHOW TRIGGERS");
    console.log('\n🔧 Database triggers:');
    console.table(triggers);

    console.log('\n✅ Debug information logged. Check the console output.');
  } catch (error) {
    console.error('❌ Error debugging database:', error);
  } finally {
    // Close the connection
    pool.end();
    process.exit();
  }
}

debugTableStructure();
