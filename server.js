// server.js
const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);
const path = require("path");

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

let listenerCount = 0;

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);
  listenerCount++;
  io.emit("listenerCount", listenerCount);

  // Broadcast audio chunk to everyone except sender
  socket.on("voice", (data) => {
    socket.broadcast.emit("voice", data);
  });

  // Chat messages / letters: broadcast to all
  socket.on("userMessage", (data) => {
    console.log("Message:", data);
    io.emit("newMessage", data);
  });

  // Room-based invites (optional)
  socket.on("inviteGuest", (guestId) => {
    io.to(guestId).emit("invited");
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    listenerCount = Math.max(0, listenerCount - 1);
    io.emit("listenerCount", listenerCount);
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));