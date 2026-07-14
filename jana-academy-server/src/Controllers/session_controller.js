const Session = require("../Schema/sessionSchema");
const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const { sanitizeText } = require("../Utils/sanitize");

async function getActiveSession(req, res) {
  try {
    const session = await Session.findOne({ isActive: true }).populate("createdBy", "name email");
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
    const { name } = req.body;
    const sanitizedName = sanitizeText(name);
    if (!sanitizedName) {
      return res.status(400).json({ message: "Session name is invalid" });
    }

    // Set all previous sessions to inactive
    await Session.updateMany({ isActive: true }, { isActive: false });

    const session = await Session.create({
      name: sanitizedName,
      isActive: true,
      status: "Created",
      createdBy: req.mongoUser._id,
    });

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "session-created", sessionId: session._id });
    }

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

    session.status = "Started";
    session.startTime = new Date();
    await session.save();

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "session-started", sessionId: session._id });
    }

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

    session.status = "Ended";
    session.endTime = new Date();
    await session.save();

    // Mark active question in ended session as inactive
    await Question.updateMany({ sessionId: session._id, isActive: true }, { isActive: false });

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "session-ended", sessionId: session._id });
    }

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
      .populate("createdBy", "name email")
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
    const session = await Session.findById(id).populate("createdBy", "name email");
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    const allQuestions = await Question.find({ sessionId: session._id }).sort({ createdAt: -1 });

    const { questionId } = req.query;
    let question = null;

    if (questionId) {
      question = await Question.findById(questionId);
    } else {
      // Find active question, otherwise fallback to the latest released question
      question = allQuestions.find((q) => q.isActive) || allQuestions[0] || null;
    }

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

    if (questionIds.length > 0) {
      // Delete all answers linked to these questions
      await Answer.deleteMany({ questionId: { $in: questionIds } });
      // Delete all questions linked to this session
      await Question.deleteMany({ sessionId: session._id });
    }

    // Delete the session
    await Session.deleteOne({ _id: session._id });

    // If the deleted session was the active one, mark the most recent session as active
    if (session.isActive) {
      const latestSession = await Session.findOne().sort({ createdAt: -1 });
      if (latestSession) {
        latestSession.isActive = true;
        await latestSession.save();
      }
    }

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "session-deleted", sessionId: session._id });
    }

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
