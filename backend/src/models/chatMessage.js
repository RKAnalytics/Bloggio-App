const { query } = require("../config/db");

const ChatMessage = {
  // Save a message to the database
  async create(senderId, receiverId, messageText) {
    const result = await query(
      `INSERT INTO chat_messages (sender_id, receiver_id, message_text)
       VALUES ($1, $2, $3)
       RETURNING id, sender_id, receiver_id, message_text, created_at`,
      [senderId, receiverId, messageText]
    );
    return result.rows[0];
  },

  // Get conversation between two users
  async getConversation(userId1, userId2) {
    const result = await query(
      `SELECT 
         cm.id,
         cm.message_text,
         cm.created_at,
         cm.sender_id,
         cm.receiver_id,
         u.name AS sender_name,
         u."profilePicUrl" AS sender_pic
       FROM chat_messages cm
       JOIN users u ON u.id = cm.sender_id
       WHERE (cm.sender_id = $1 AND cm.receiver_id = $2)
          OR (cm.sender_id = $2 AND cm.receiver_id = $1)
       ORDER BY cm.created_at ASC`,
      [userId1, userId2]
    );
    return result.rows;
  },

  // Get all users that the current user has chatted with (inbox)
  async getChatUsers(userId) {
    const result = await query(
      `SELECT DISTINCT
         u.id,
         u.name,
         u."profilePicUrl"
       FROM chat_messages cm
       JOIN users u ON (
         u.id = cm.sender_id OR u.id = cm.receiver_id
       )
       WHERE (cm.sender_id = $1 OR cm.receiver_id = $1)
         AND u.id != $1`,
      [userId]
    );
    return result.rows;
  },

  // Get all users except current user (to start new chat)
  async getAllOtherUsers(userId) {
    const result = await query(
      `SELECT id, name, "profilePicUrl" FROM users WHERE id != $1 ORDER BY name`,
      [userId]
    );
    return result.rows;
  },
};

module.exports = ChatMessage;
