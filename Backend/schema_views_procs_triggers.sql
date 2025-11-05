-- VIEWS --
CREATE OR REPLACE VIEW question_stats AS
SELECT 
    q.questionid,
    q.title,
    u.username as author,
    COUNT(DISTINCT a.answerid) as answer_count,
    q.view_count,
    q.is_resolved,
    q.createdAt
FROM questions q
LEFT JOIN users u ON q.userid = u.userid
LEFT JOIN answers a ON q.questionid = a.questionid
GROUP BY q.questionid, q.title, u.username, q.view_count, q.is_resolved, q.createdAt;

CREATE OR REPLACE VIEW user_reputation AS
SELECT 
    u.userid,
    u.username,
    u.reputation,
    COUNT(DISTINCT q.questionid) as questions_asked,
    COUNT(DISTINCT a.answerid) as answers_given
FROM users u
LEFT JOIN questions q ON u.userid = q.userid
LEFT JOIN answers a ON u.userid = a.userid
GROUP BY u.userid, u.username, u.reputation;

-- PROCEDURES --
CREATE PROCEDURE UpdateUserReputation(IN user_id INT)
BEGIN
    DECLARE question_count INT DEFAULT 0;
    DECLARE answer_count INT DEFAULT 0;
    DECLARE accepted_count INT DEFAULT 0;
    DECLARE vote_score INT DEFAULT 0;
    DECLARE new_reputation INT DEFAULT 0;
    SELECT COUNT(*) INTO question_count FROM questions WHERE userid = user_id;
    SELECT COUNT(*) INTO answer_count FROM answers WHERE userid = user_id;
    SELECT COUNT(*) INTO accepted_count FROM answers WHERE userid = user_id AND is_accepted = 1;
    SELECT COALESCE(SUM(CASE WHEN av.vote_type = 'up' THEN 1 WHEN av.vote_type = 'down' THEN -1 ELSE 0 END), 0)
        INTO vote_score 
        FROM answers a 
        LEFT JOIN answer_votes av ON a.answerid = av.answerid 
        WHERE a.userid = user_id;
    SET new_reputation = (question_count * 1) + (answer_count * 2) + (accepted_count * 10) + vote_score;
    UPDATE users SET reputation = new_reputation WHERE userid = user_id;
END;

CREATE PROCEDURE CreateNotification(
    IN user_id INT,
    IN notif_type VARCHAR(20),
    IN notif_title VARCHAR(255),
    IN notif_message TEXT,
    IN question_id VARCHAR(255),
    IN answer_id VARCHAR(255)
)
BEGIN
    INSERT INTO notifications (userid, type, title, message, related_id)
    VALUES (user_id, notif_type, notif_title, notif_message, question_id);
END;

-- TRIGGERS --
CREATE TRIGGER after_answer_accepted
AFTER UPDATE ON answers
FOR EACH ROW
BEGIN
    IF NEW.is_accepted = 1 AND OLD.is_accepted = 0 THEN
        CALL UpdateUserReputation(NEW.userid);
        CALL CreateNotification(
            NEW.userid,
            'accepted',
            'Your answer was accepted!',
            'Your answer to a question has been marked as accepted.',
            NEW.questionid,
            NEW.answerid
        );
    END IF;
END;

CREATE TRIGGER after_answer_created
AFTER INSERT ON answers
FOR EACH ROW
BEGIN
    DECLARE question_owner_id INT;
    SELECT userid INTO question_owner_id FROM questions WHERE questionid = NEW.questionid;
    CALL CreateNotification(
        question_owner_id,
        'answer',
        'New answer to your question',
        'Someone has answered your question.',
        NEW.questionid,
        NEW.answerid
    );
END;
