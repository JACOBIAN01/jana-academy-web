const Session = require("../Schema/sessionSchema");
const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");
const { readText } = require("../Utils/validate");
const { broadcastQuizEvent } = require("../Realtime/quizArena");
const { findCurrentQuestion } = require("./quiz_controller");
const {
  isQuizStaff,
  questionStatus,
  sortQuestions,
  gradesVisible,
  questionForStaff,
  questionForPlayers,
  answerForPlayer,
  rankRows,
} = require("../Utils/quizRules");

const MAX_SESSION_NAME_LENGTH = 120;
// Every signed-in user sees sessions; they only need to know who ran one.
const CREATOR_FIELDS = "name";
// The most players a leaderboard lists.
const MAX_LEADERBOARD_ROWS = 500;

/** Closes every open question matching `filter`, so none keeps taking answers. */
function closeOpenQuestions(filter) {
  return Question.updateMany(
    { ...filter, isActive: true },
    { $set: { isActive: false, status: "closed", closedAt: new Date() } }
  );
}

async function getActiveSession(req, res) {
  try {
    const session = await Session.findOne({ isActive: true }).populate("createdBy", CREATOR_FIELDS);
    if (!session) {
      return res.status(200).json({ session: null, question: null, userAnswer: null });
    }

    const question = await findCurrentQuestion(session);
    if (!question) {
      return res.status(200).json({ session, question: null, userAnswer: null });
    }
    if (isQuizStaff(req.mongoUser)) {
      return res.status(200).json({ session, question: questionForStaff(question), userAnswer: null });
    }

    const answer = await Answer.findOne({ questionId: question._id, userId: req.mongoUser._id });
    return res.status(200).json({
      session,
      question: questionForPlayers(question),
      userAnswer: answer ? answerForPlayer(answer, gradesVisible(question, session)) : null,
    });
  } catch (error) {
    console.error("Get Active Session Error:", error);
    return res.status(500).json({ message: "Failed to fetch active session" });
  }
}

async function createSession(req, res) {
  try {
    const name = readText((req.body || {}).name, {
      field: "Session name",
      max: MAX_SESSION_NAME_LENGTH,
      required: true,
    });
    if (name.error) {
      return res.status(400).json({ message: name.error });
    }

    // Never orphan a live session: it must be ended before a new one is created.
    const liveSession = await Session.findOne({ isActive: true, status: "Started" });
    if (liveSession) {
      return res.status(409).json({
        message: "End the live session before creating a new one",
      });
    }

    // Set all previous sessions to inactive, and close any question still
    // open in them so it cannot keep accepting answers.
    await Session.updateMany({ isActive: true }, { isActive: false });
    await closeOpenQuestions({});

    const session = await Session.create({
      // Stored as plain text; React escapes it when rendering.
      name: name.value,
      isActive: true,
      status: "Created",
      createdBy: req.mongoUser._id,
    });

    broadcastQuizEvent(req, { type: "session-created", sessionId: String(session._id) });

    return res.status(201).json({
      message: "Session created successfully",
      session,
    });
  } catch (error) {
    console.error("Create Session Error:", error);
    return res.status(500).json({ message: "Failed to create session" });
  }
}

async function startSession(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (!session.isActive) {
      return res.status(400).json({ message: "Only the current session can be started" });
    }
    if (session.status !== "Created") {
      return res.status(400).json({ message: `Session is already ${session.status.toLowerCase()}` });
    }

    session.status = "Started";
    session.startTime = new Date();
    await session.save();

    broadcastQuizEvent(req, { type: "session-started", sessionId: String(session._id) });

    return res.status(200).json({
      message: "Session started successfully",
      session,
    });
  } catch (error) {
    console.error("Start Session Error:", error);
    return res.status(500).json({ message: "Failed to start session" });
  }
}

async function endSession(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.status === "Ended") {
      return res.status(400).json({ message: "Session has already ended" });
    }

    session.status = "Ended";
    session.endTime = new Date();
    await session.save();

    // Stop taking answers. Closed questions can still be revealed afterwards.
    await closeOpenQuestions({ sessionId: session._id });

    broadcastQuizEvent(req, { type: "session-ended", sessionId: String(session._id) });

    return res.status(200).json({
      message: "Session ended successfully",
      session,
    });
  } catch (error) {
    console.error("End Session Error:", error);
    return res.status(500).json({ message: "Failed to end session" });
  }
}

async function getAllSessions(req, res) {
  try {
    const sessions = await Session.find()
      .populate("createdBy", CREATOR_FIELDS)
      .sort({ createdAt: -1 });
    return res.status(200).json(sessions);
  } catch (error) {
    console.error("Get All Sessions Error:", error);
    return res.status(500).json({ message: "Failed to fetch sessions" });
  }
}

/**
 * One session with its questions in quiz order. Quiz staff get everything,
 * drafts and answers included. Players get the questions asked so far, with
 * answers only once revealed, and their own answers.
 */
async function getSessionDetails(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id).populate("createdBy", CREATOR_FIELDS);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const questions = sortQuestions(await Question.find({ sessionId: session._id }));
    // Players see how long the quiz is, though not the questions to come.
    const sessionOut = { ...session.toObject(), totalQuestions: questions.length };

    if (isQuizStaff(req.mongoUser)) {
      const answers =
        questions.length > 0
          ? await Answer.find({ questionId: { $in: questions.map((q) => q._id) } })
              .populate("userId", "name email photoURL")
              .sort({ createdAt: 1 })
          : [];
      return res.status(200).json({
        session: sessionOut,
        questions: questions.map(questionForStaff),
        answers,
      });
    }

    const asked = questions.filter((q) => questionStatus(q) !== "draft");
    const mine =
      asked.length > 0
        ? await Answer.find({
            questionId: { $in: asked.map((q) => q._id) },
            userId: req.mongoUser._id,
          })
        : [];
    const askedById = new Map(asked.map((q) => [String(q._id), q]));
    return res.status(200).json({
      session: sessionOut,
      questions: asked.map(questionForPlayers),
      myAnswers: mine.map((answer) =>
        answerForPlayer(answer, gradesVisible(askedById.get(String(answer.questionId)), session))
      ),
    });
  } catch (error) {
    console.error("Get Session Details Error:", error);
    return res.status(500).json({ message: "Failed to fetch session details" });
  }
}

/**
 * Players ranked by points in one session, ties broken by less time spent on
 * their correct answers. Players only count marks they may already see, so
 * the leaderboard never gives away an answer before its reveal.
 */
async function getSessionLeaderboard(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id, { status: 1 });
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const staff = isQuizStaff(req.mongoUser);
    const questions = await Question.find(
      { sessionId: session._id },
      { status: 1, isActive: 1 }
    );
    const asked = questions.filter((q) => questionStatus(q) !== "draft");
    const counted = asked.filter((q) => staff || gradesVisible(q, session));

    const isCorrect = { $eq: ["$isCorrect", true] };
    const totals =
      counted.length > 0
        ? await Answer.aggregate([
            { $match: { questionId: { $in: counted.map((q) => q._id) } } },
            {
              $group: {
                _id: "$userId",
                points: { $sum: { $cond: [isCorrect, "$pointsAwarded", 0] } },
                correct: { $sum: { $cond: [isCorrect, 1, 0] } },
                answered: { $sum: 1 },
                time: { $sum: { $cond: [isCorrect, { $ifNull: ["$timeTaken", 0] }, 0] } },
              },
            },
            { $sort: { points: -1, time: 1, _id: 1 } },
            { $limit: MAX_LEADERBOARD_ROWS },
          ])
        : [];

    const users = await User.find(
      { _id: { $in: totals.map((row) => row._id) } },
      { name: 1, photoURL: 1 }
    );
    const usersById = new Map(users.map((u) => [String(u._id), u]));
    const rows = rankRows(
      totals.map(({ _id, points, correct, answered, time }) => {
        const user = usersById.get(String(_id));
        return {
          userId: String(_id),
          name: (user && user.name) || "Player",
          photoURL: (user && user.photoURL) || "",
          points,
          correct,
          answered,
          time,
        };
      })
    );

    return res.status(200).json({
      rows,
      // "After 3 of 4 questions": how many questions the totals include.
      countedQuestions: counted.length,
      askedQuestions: asked.length,
    });
  } catch (error) {
    console.error("Get Session Leaderboard Error:", error);
    return res.status(500).json({ message: "Failed to fetch the leaderboard" });
  }
}

/** Lowers a student's points total by `points`, never below zero. */
function takeBackPoints(userId, points) {
  return User.updateOne(
    { _id: userId },
    [
      {
        $set: {
          points: { $max: [0, { $subtract: [{ $ifNull: ["$points", 0] }, points] }] },
        },
      },
    ],
    { updatePipeline: true }
  );
}

async function deleteSession(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    // Find all questions linked to this session
    const questions = await Question.find({ sessionId: session._id });
    const questionIds = questions.map((q) => q._id);

    // The points each student earned in this session, to take back below.
    const earned =
      questionIds.length > 0
        ? await Answer.aggregate([
            { $match: { questionId: { $in: questionIds }, isCorrect: true, pointsAwarded: { $gt: 0 } } },
            { $group: { _id: "$userId", points: { $sum: "$pointsAwarded" } } },
          ])
        : [];

    if (questionIds.length > 0) {
      // Delete all answers linked to these questions
      await Answer.deleteMany({ questionId: { $in: questionIds } });
      // Delete all questions linked to this session
      await Question.deleteMany({ sessionId: session._id });
    }

    // Delete the session
    await Session.deleteOne({ _id: session._id });

    // Only after the answers are gone, so a retry can never take points twice.
    // A failure here leaves some totals too high, as before this existed, but
    // the session is deleted either way.
    try {
      await Promise.all(earned.map(({ _id, points }) => takeBackPoints(_id, points)));
    } catch (error) {
      console.error("Delete Session: failed to take back points:", error);
    }

    // If the deleted session was the active one, mark the most recent session as active
    if (session.isActive) {
      const latestSession = await Session.findOne().sort({ createdAt: -1 });
      if (latestSession) {
        latestSession.isActive = true;
        await latestSession.save();
      }
    }

    broadcastQuizEvent(req, { type: "session-deleted", sessionId: String(session._id) });

    return res.status(200).json({
      message: "Session and all associated data deleted successfully",
    });
  } catch (error) {
    console.error("Delete Session Error:", error);
    return res.status(500).json({ message: "Failed to delete session" });
  }
}

module.exports = {
  getActiveSession,
  createSession,
  startSession,
  endSession,
  getAllSessions,
  getSessionDetails,
  getSessionLeaderboard,
  deleteSession,
};
