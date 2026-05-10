const ChatMessage = require("../models/chatMessage");

// Show the chat inbox - list of users + start new chat
async function getChatInbox(req, res) {
  if (!req.user) return res.redirect("/user/signin");

  const chatUsers = await ChatMessage.getChatUsers(req.user._id);
  const allUsers = await ChatMessage.getAllOtherUsers(req.user._id);

  return res.render("chat", {
    user: req.user,
    chatUsers,
    allUsers,
    activeChatUser: null,
    messages: [],
  });
}

// Show conversation with a specific user
async function getConversation(req, res) {
  if (!req.user) return res.redirect("/user/signin");

  const otherUserId = req.params.userId;
  const messages = await ChatMessage.getConversation(req.user._id, otherUserId);
  const chatUsers = await ChatMessage.getChatUsers(req.user._id);
  const allUsers = await ChatMessage.getAllOtherUsers(req.user._id);

  // Find the other user's info
  const activeChatUser = allUsers.find((u) => u.id === otherUserId) || null;

  return res.render("chat", {
    user: req.user,
    chatUsers,
    allUsers,
    activeChatUser,
    messages,
  });
}

module.exports = { getChatInbox, getConversation };
