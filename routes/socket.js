const socketIo = require("socket.io");


function initializeSocket(server) {
  const io = socketIo(server);

  io.on("connection", (socket) => {
    console.log("A user connected");

    socket.on("join", (room) => {
      socket.join(room);
    });

    socket.on("message", (data) => {
      const {  active_id,chat_room, chat_id  } = data;
      io.to(chat_room).emit("message", { active_id, chat_id });
      console.log("New message emmitted from:" + active_id + " Chat Id: " + chat_id);
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");

      // Handle disconnection logic if necessary
    });
  });
}

module.exports = { initializeSocket };
