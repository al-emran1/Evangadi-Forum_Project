const { pool } = require('./config/dbConfig');

async function fixDatabase() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // 1. Check answers table structure
    console.log('\n🔍 Checking answers table structure...');
    const [answersColumns] = await connection.query('SHOW COLUMNS FROM answers');
    console.log('Answers table columns:');
    console.table(answersColumns.map(col => ({
      Field: col.Field,
      Type: col.Type,
      Null: col.Null,
      Key: col.Key,
      Default: col.Default,
      Extra: col.Extra
    })));

    // 2. Check for any triggers
    console.log('\n🔍 Checking for triggers...');
    const [triggers] = await connection.query('SHOW TRIGGERS');
    console.table(triggers);

    // 3. Fix the after_answer_created trigger if it exists
    if (triggers.some(t => t.Trigger === 'after_answer_created')) {
      console.log('\n🛠️  Fixing after_answer_created trigger...');
      await connection.query(`
        DROP TRIGGER IF EXISTS after_answer_created;
      `);
      
      await connection.query(`
        CREATE TRIGGER after_answer_created
        AFTER INSERT ON answers
        FOR EACH ROW
        BEGIN
          DECLARE question_owner_id INT;
          DECLARE question_content TEXT;
          
          -- Get the question owner and content
          SELECT user_id, content INTO question_owner_id, question_content 
          FROM questions 
          WHERE question_id = NEW.questionid;
          
          -- Only create notification if the answerer is not the question owner
          IF question_owner_id IS NOT NULL AND question_owner_id != NEW.userid THEN
            -- Get the answerer's username
            SET @answerer_username = (
              SELECT username FROM users WHERE userid = NEW.userid
            );
            
            -- Create notification with the question content
            INSERT INTO notifications (userid, type, message, related_id, created_at, is_read)
            VALUES (
              question_owner_id,
              'answer',
              CONCAT(IFNULL(@answerer_username, 'Someone'), ' answered your question: ', 
                    LEFT(question_content, 50), 
                    IF(LENGTH(question_content) > 50, '...', '')),
              NEW.questionid,
              NOW(),
              FALSE
            );
          END IF;
        END;
      `);
      console.log('✅ Trigger fixed successfully');
    }

    // 4. Check if all required columns exist in answers table
    const requiredColumns = [
      'answerid',
      'userid',
      'questionid',
      'answer',
      'createdAt',
      'is_accepted'
    ];

    const existingColumns = answersColumns.map(col => col.Field);
    const missingColumns = requiredColumns.filter(col => !existingColumns.includes(col));

    if (missingColumns.length > 0) {
      console.log('\n🛠️  Adding missing columns to answers table...');
      for (const column of missingColumns) {
        let columnDefinition = '';
        switch (column) {
          case 'answerid':
            columnDefinition = 'ADD COLUMN answerid VARCHAR(50) PRIMARY KEY FIRST';
            break;
          case 'userid':
            columnDefinition = 'ADD COLUMN userid INT NOT NULL AFTER answerid';
            break;
          case 'questionid':
            columnDefinition = 'ADD COLUMN questionid VARCHAR(50) NOT NULL AFTER userid';
            break;
          case 'answer':
            columnDefinition = 'ADD COLUMN answer TEXT NOT NULL AFTER questionid';
            break;
          case 'createdAt':
            columnDefinition = 'ADD COLUMN createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER answer';
            break;
          case 'is_accepted':
            columnDefinition = 'ADD COLUMN is_accepted TINYINT(1) DEFAULT 0 AFTER createdAt';
            break;
        }
        
        await connection.query(`ALTER TABLE answers ${columnDefinition}`);
        console.log(`✅ Added column: ${column}`);
      }
    }

    console.log('\n✅ Database check and fix completed successfully!');
  } catch (error) {
    console.error('❌ Error during database fix:', error);
  } finally {
    if (connection) await connection.release();
    await pool.end();
    process.exit();
  }
}

fixDatabase();
