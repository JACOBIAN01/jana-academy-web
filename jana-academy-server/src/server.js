const express = require("express");
const cors = require("cors");
require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const router = require("./Routes/routes");
const connectDB = require("./db/index");
const { setupQuizArenaSocket } = require("./Realtime/quizArena");
const { resumeAutoCloses } = require("./Controllers/quiz_controller");

const app = express();
const PORT = process.env.PORT || 8000;

// Default JSON body limit. Image upload routes use a larger limit, applied in
// routes.js only after the caller is authenticated and authorized.
const DEFAULT_BODY_LIMIT = "100kb";
// Question routes may carry a picture: adding a question, and editing one.
const IMAGE_UPLOAD_PATHS =
  /^\/api\/v1\/((gallery|special|upcoming)(\/|$)|sessions\/[^/]+\/questions\/?$|questions\/[^/]+\/?$)/;

const clientOrigin = process.env.NODE_ENV === "production"
  ? (process.env.CLIENT_URL || "https://jana-academy.vercel.app")
  : "*";

// Number of reverse proxies in front of the app (Render's load balancer = 1).
// Needed so req.ip, used by the rate limiter, is the real client address.
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
app.set("trust proxy", Number.isInteger(trustProxyHops) && trustProxyHops >= 0 ? trustProxyHops : 1);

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

const defaultJsonParser = express.json({ limit: DEFAULT_BODY_LIMIT });
app.use((req, res, next) => {
  if (IMAGE_UPLOAD_PATHS.test(req.path)) {
    return next();
  }
  return defaultJsonParser(req, res, next);
});

app.use("/api/v1", router);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Not found" });
});

// Central error handler: keeps error responses JSON and never leaks internals.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON body" });
  }
  console.error("Unhandled request error:", err);
  return res.status(500).json({ message: "Internal server error" });
});

setupQuizArenaSocket(io);

async function startServer() {
  await connectDB();
  // Timed questions left open by a restart still close on time.
  try {
    await resumeAutoCloses(app);
  } catch (error) {
    console.error("Failed to restore quiz timers:", error);
  }

  server.listen(PORT, () => {
    console.log(`Server Running on PORT ${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = { app, server, io };
