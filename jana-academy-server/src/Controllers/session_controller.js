const Session = require("../Schema/sessionSchema");
const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");
const { isValidObjectId, readText } = require("../Utils/validate");
const { broadcastQuizEvent } = require("../Realtime/quizArena");

const MAX_SESSION_NAME_LENGTH = 120;
// Every signed-in user sees sessions; they only need to know who ran one.
const CREATOR_FIELDS = "name";

async function getActiveSession(req, res) {
  try {
    const session = await Session.findOne({ isActive: true }).populate("createdBy", CREATOR_FIELDS);
    if (!session) {
      return res.status(200).json({ session: null, question: null, userAnswer: null });
    }

    const question = await Question.findOne({ sessionId: session._id, isActive: true });
    let userAnswer = null;
    if (question) {
      userAnswer = await Answer.findOne({
        questionId: question._id,
        userId: req.mongoUser._id,
      });
    }

    return res.status(200).json({ session, question, userAnswer });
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
    await Question.updateMany({ isActive: true }, { isActive: false });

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

    // Mark active question in ended session as inactive
    await Question.updateMany({ sessionId: session._id, isActive: true }, { isActive: false });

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

async function getSessionDetails(req, res) {
  try {
    const { id } = req.params;
    const session = await Session.findById(id).populate("createdBy", CREATOR_FIELDS);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const allQuestions = await Question.find({ sessionId: session._id }).sort({ createdAt: -1 });

    const { questionId } = req.query;
    if (questionId !== undefined && !isValidObjectId(questionId)) {
      return res.status(400).json({ message: "questionId is invalid" });
    }

    // Use the requested question only if it belongs to this session; otherwise
    // fall back to the active question, then the latest released one.
    const requestedQuestion = questionId
      ? allQuestions.find((q) => q._id.toString() === questionId)
      : undefined;
    const question =
      requestedQuestion || allQuestions.find((q) => q.isActive) || allQuestions[0] || null;

    let userAnswer = null;
    let submissions = [];

    const isQuizMasterOrAdmin =
      req.mongoUser.role === "Admin" ||
      req.mongoUser.role === "Super_Admin" ||
      req.mongoUser.role === "Quiz_Master";

    let sessionAnswers = [];
    if (isQuizMasterOrAdmin && allQuestions.length > 0) {
      const allQuestionIds = allQuestions.map((q) => q._id);
      sessionAnswers = await Answer.find({ questionId: { $in: allQuestionIds } })
        .populate("userId", "name email photoURL points")
        .sort({ createdAt: 1 });
    }

    if (question) {
      if (isQuizMasterOrAdmin) {
        submissions = await Answer.find({ questionId: question._id })
          .populate("userId", "name email photoURL points")
          .sort({ createdAt: 1 });
      } else {
        userAnswer = await Answer.findOne({
          questionId: question._id,
          userId: req.mongoUser._id,
        });
      }
    }

    return res.status(200).json({
      session,
      allQuestions,
      question, // This is the selected or active question
      userAnswer,
      submissions: isQuizMasterOrAdmin ? submissions : undefined,
      sessionAnswers: isQuizMasterOrAdmin ? sessionAnswers : undefined,
    });
  } catch (error) {
    console.error("Get Session Details Error:", error);
    return res.status(500).json({ message: "Failed to fetch session details" });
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
  deleteSession,
};
