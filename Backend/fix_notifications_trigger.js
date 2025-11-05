const { pool } = require('./config/dbConfig');

async function fixNotificationsTrigger() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Drop the existing trigger if it exists
    console.log('\n🔧 Dropping existing after_answer_created trigger...');
    await connection.query('DROP TRIGGER IF EXISTS after_answer_created');
    
    // Create the fixed trigger with correct column names
    console.log('\n🔧 Creating fixed after_answer_created trigger...');
    await connection.query(`
      CREATE TRIGGER after_answer_created
      AFTER INSERT ON answers
      FOR EACH ROW 
      BEGIN
        DECLARE question_owner_id INT;
        DECLARE question_title VARCHAR(500);
        DECLARE question_description TEXT;

        -- Get the question owner and content
        SELECT userid, title, description 
        INTO question_owner_id, question_title, question_description
        FROM questions
        WHERE questionid = NEW.questionid;

        -- Only create notification if the answerer is not the question owner
        IF question_owner_id IS NOT NULL AND question_owner_id != NEW.userid THEN
          -- Get the answerer's username
          SET @answerer_username = (
            SELECT username FROM users WHERE userid = NEW.userid
          );
          
          -- Use title if available, otherwise use first part of description
          SET @question_preview = IFNULL(
            question_title, 
            IF(
              LENGTH(question_description) > 50, 
              CONCAT(SUBSTRING(question_description, 1, 50), '...'),
              question_description
            )
          );

          -- Create notification with correct column names
          INSERT INTO notifications (
            userid, 
            type, 
            message, 
            related_id, 
            is_read,
            createdAt
          ) VALUES (
            question_owner_id,
            'answer',
            CONCAT(
              IFNULL(CONCAT('@', @answerer_username), 'Someone'), 
              ' answered your question: ', 
              @question_preview
            ),
            NEW.questionid,
            FALSE,
            NOW()
          );
        END IF;
      END;
    `);
    
    console.log('\n✅ Trigger fixed successfully!');
    
  } catch (error) {
    console.error('❌ Error fixing notifications trigger:', error);
    throw error;
  } finally {
    if (connection) await connection.release();
    await pool.end();
  }
}

fixNotificationsTrigger()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
