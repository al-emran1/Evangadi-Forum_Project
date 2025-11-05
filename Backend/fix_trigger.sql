-- Drop the existing trigger if it exists
DROP TRIGGER IF EXISTS after_answer_created;

-- Recreate the trigger with the correct column names
DELIMITER //
CREATE TRIGGER after_answer_created
AFTER INSERT ON answers
FOR EACH ROW
BEGIN
    DECLARE question_owner_id INT;
    DECLARE question_content TEXT;
    
    -- Get the question owner and content
    SELECT userid, content INTO question_owner_id, question_content 
    FROM questions 
    WHERE questionid = NEW.questionid;
    
    -- Only create notification if the answerer is not the question owner
    IF question_owner_id IS NOT NULL AND question_owner_id != NEW.userid THEN
        -- Get the answerer's username
        SET @answerer_username = (
            SELECT username FROM users WHERE userid = NEW.userid
        );
        
        -- Create notification with the question content
        CALL CreateNotification(
            question_owner_id,
            'answer',
            CONCAT('New answer from ', IFNULL(@answerer_username, 'a user')),
            CONCAT(IFNULL(@answerer_username, 'A user'), ' has answered your question: ', 
                  LEFT(question_content, 50), 
                  IF(LENGTH(question_content) > 50, '...', '')),
            NEW.questionid,
            NEW.answerid
        );
    END IF;
END//
DELIMITER ;
