const fs = require("fs");
const https = require("https");
const express = require("express");
const { Server } = require("socket.io");

const app = express();

// Load your SSL certificate and key
const options = {
  key: fs.readFileSync("key.pem"),
  cert: fs.readFileSync("cert.pem")
};

// Create HTTPS server with SSL options
const server = https.createServer(options, app);

// Create Socket.io server (secure WSS)
const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(express.static("public"));

io.on("connection", (socket) => {
  console.log("✅ User connected");

  socket.on("audio-stream", (data) => {
    socket.broadcast.emit("audio-stream", data);
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected");
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`HTTPS server running on port ${PORT}`);
});