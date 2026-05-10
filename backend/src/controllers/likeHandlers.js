const Like = require("../models/like");

// POST /blog/like/:id  — toggle like on a blog
async function toggleLike(req, res) {
  if (!req.user) return res.redirect("/user/signin");

  await Like.toggle(req.user._id, req.params.id);
  // Redirect back to the blog
  return res.redirect(`/blog/${req.params.id}`);
}

module.exports = { toggleLike };
