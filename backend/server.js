const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Track rooms and users
const rooms = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-room", (roomId) => {
    socket.join(roomId);
    
    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }
    
    // Add user to room
    rooms.get(roomId).add(socket.id);
    
    // Notify others in the room (excluding the new user)
    socket.to(roomId).emit("user-joined", socket.id);
    
    // Send updated participant count to all users in the room
    io.to(roomId).emit("participants-updated", rooms.get(roomId).size);
    
    console.log(`User ${socket.id} joined room ${roomId}`);
  });

  socket.on("signal", ({ roomId, target, data }) => {
    // If target is specified, send to that specific user
    // Otherwise, broadcast to all users in the room except the sender
    if (target) {
      socket.to(target).emit("signal", { data, from: socket.id });
    } else {
      socket.to(roomId).emit("signal", { data, from: socket.id });
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    
    // Remove user from all rooms
    for (const [roomId, users] of rooms.entries()) {
      if (users.has(socket.id)) {
        users.delete(socket.id);
        socket.to(roomId).emit("user-left", socket.id);
        io.to(roomId).emit("participants-updated", users.size);
        
        // Clean up empty rooms
        if (users.size === 0) {
          rooms.delete(roomId);
        }
      }
    }
  });
});

server.listen(5000, () => console.log("Signaling server running on :5000"));