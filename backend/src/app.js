require('dotenv').config() 

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const userRouter = require("./routes/user");
const { connectToPostgreSQL } = require("./config/connection");
const cookieParser = require('cookie-parser');
const { checkForCookieAuhtentication } = require("./middlewares/auth");
const blogRouter = require("./routes/blog");
const generalRouter = require("./routes/home");
const chatRouter = require("./routes/chat");
const ChatMessage = require("./models/chatMessage");

connectToPostgreSQL().then(() =>
  console.log("PostgreSQL Connected"),
);

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const Port = process.env.PORT || 8000;

app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(checkForCookieAuhtentication("token"));
app.use(express.static(path.resolve("./Public")));

app.use("/user", userRouter);
app.use("/blog", blogRouter);
app.use("/chat", chatRouter);
app.use("/", generalRouter);


// ─── Socket.IO Chat (Piyush Garg style) ─────────────────────────────────────
// Each user joins a personal room named after their user id.
// When a message is sent, we save it to DB and emit it to receiver's room.

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // Client calls this right after connecting to join their personal room
  socket.on("join", (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their room`);
  });

  // Client emits "sendMessage" with { senderId, receiverId, message, senderName, senderPic }
  socket.on("sendMessage", async ({ senderId, receiverId, message, senderName, senderPic }) => {
    // Save to PostgreSQL
    const saved = await ChatMessage.create(senderId, receiverId, message);

    const payload = {
      id: saved.id,
      message_text: saved.message_text,
      created_at: saved.created_at,
      sender_id: senderId,
      sender_name: senderName,
      sender_pic: senderPic,
    };

    // Send to receiver's room
    io.to(receiverId).emit("receiveMessage", payload);
    // Send back to sender's room
    io.to(senderId).emit("receiveMessage", payload);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});
// ─────────────────────────────────────────────────────────────────────────────


server.listen(Port, () => {
  console.log(`Server is listening on Port ${Port}`);
});
