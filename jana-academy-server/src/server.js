const express = require("express");
const cors = require("cors");
require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const router = require("./Routes/routes");
const connectDB = require("./db/index");

const app = express();
const PORT = process.env.PORT || 8000;

const clientOrigin = process.env.NODE_ENV === "production"
  ? (process.env.CLIENT_URL || "https://jana-academy.vercel.app")
  : "*";

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    methods: ["GET", "POST", "PATCH", "DELETE"],
  },
});

app.set("io", io);

app.use(cors({
  origin: clientOrigin
}));
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

app.use("/api/v1", router);

io.on("connection", (socket) => {
  console.log("Client connected via WebSocket:", socket.id);

  socket.on("join-quiz-arena", () => {
    socket.join("quiz-arena-room");
    console.log(`Socket ${socket.id} joined quiz arena room`);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected from WebSocket:", socket.id);
  });
});

async function startServer() {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`Server Running on PORT ${PORT}`);
  });
}

startServer();