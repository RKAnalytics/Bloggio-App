const express = require("express");
const { getChatInbox, getConversation } = require("../controllers/chatHandlers");

const chatRouter = express.Router();

// GET /chat  — inbox
chatRouter.get("/", getChatInbox);

// GET /chat/:userId  — open conversation with specific user
chatRouter.get("/:userId", getConversation);

module.exports = chatRouter;
