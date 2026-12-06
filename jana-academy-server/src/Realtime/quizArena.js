const { verifyFirebaseIdToken } = require("../Utils/authUtils");
const User = require("../Schema/userSchema");

// Everyone on the Quiz Arena page: session changes and released questions.
const QUIZ_ROOM = "quiz-arena-room";
// Quiz masters and admins: drafts, answer keys, submissions and grading.
const STAFF_ROOM = "quiz-arena-staff";
// Everyone else: questions as players may see them, without answers until
// the reveal.
const PLAYER_ROOM = "quiz-arena-players";
const STAFF_ROLES = ["Admin", "Super_Admin", "Quiz_Master"];

const userRoom = (userId) => `quiz-user:${userId}`;

/**
 * Socket connections must carry a valid Firebase ID token in
 * `handshake.auth.token`. A client joins its rooms by emitting
 * "join-quiz-arena" after every (re)connect; the server looks the user up
 * each time, so a role change takes effect on the next join.
 * @param {import("socket.io").Server} io
 */
function setupQuizArenaSocket(io) {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (typeof token !== "string" || token.length === 0) {
      return next(new Error("Unauthorized"));
    }
    try {
      const verified = await verifyFirebaseIdToken(token);
      socket.data.firebaseUid = verified.sub;
      return next();
    } catch (error) {
      console.warn("Socket token verification failed:", error.message);
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("join-quiz-arena", async (ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        const user = await User.findOne(
          { firebaseUid: socket.data.firebaseUid },
          { role: 1, status: 1 }
        );
        if (!user || user.status === "Banned") {
          return reply({ ok: false });
        }

        const isStaff = STAFF_ROLES.includes(user.role);
        socket.join([QUIZ_ROOM, userRoom(user._id)]);
        socket.join(isStaff ? STAFF_ROOM : PLAYER_ROOM);
        socket.leave(isStaff ? PLAYER_ROOM : STAFF_ROOM);
        return reply({ ok: true });
      } catch (error) {
        console.error("Quiz Arena join failed:", error);
        return reply({ ok: false });
      }
    });
  });
}

/** Everyone in Quiz Arena. Keep these rare: every client reacts to them. */
function broadcastQuizEvent(req, event) {
  const io = req.app.get("io");
  if (io) io.to(QUIZ_ROOM).emit("quiz-event", event);
}

/** Quiz masters and admins only. */
function notifyQuizStaff(req, event) {
  const io = req.app.get("io");
  if (io) io.to(STAFF_ROOM).emit("quiz-event", event);
}

/** Everyone in Quiz Arena except quiz staff. */
function notifyQuizPlayers(req, event) {
  const io = req.app.get("io");
  if (io) io.to(PLAYER_ROOM).emit("quiz-event", event);
}

/** One student, on every device where they have Quiz Arena open. */
function notifyQuizUser(req, userId, event) {
  const io = req.app.get("io");
  if (io) io.to(userRoom(userId)).emit("quiz-event", event);
}

module.exports = {
  setupQuizArenaSocket,
  broadcastQuizEvent,
  notifyQuizStaff,
  notifyQuizPlayers,
  notifyQuizUser,
};
