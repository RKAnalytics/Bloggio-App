const { query } = require("../config/db");

const Like = {
  // Toggle like: if exists remove it, if not add it
  async toggle(userId, blogId) {
    const existing = await query(
      `SELECT id FROM likes WHERE user_id = $1 AND blog_id = $2`,
      [userId, blogId]
    );

    if (existing.rows.length > 0) {
      // Unlike
      await query(`DELETE FROM likes WHERE user_id = $1 AND blog_id = $2`, [
        userId,
        blogId,
      ]);
      return { liked: false };
    } else {
      // Like
      await query(
        `INSERT INTO likes (user_id, blog_id) VALUES ($1, $2)`,
        [userId, blogId]
      );
      return { liked: true };
    }
  },

  // Count likes for a blog
  async countForBlog(blogId) {
    const result = await query(
      `SELECT COUNT(*) AS count FROM likes WHERE blog_id = $1`,
      [blogId]
    );
    return parseInt(result.rows[0].count, 10);
  },

  // Check if user liked a specific blog
  async userLiked(userId, blogId) {
    if (!userId) return false;
    const result = await query(
      `SELECT id FROM likes WHERE user_id = $1 AND blog_id = $2`,
      [userId, blogId]
    );
    return result.rows.length > 0;
  },
};

module.exports = Like;
