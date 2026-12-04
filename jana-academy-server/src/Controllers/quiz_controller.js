const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");
const Session = require("../Schema/sessionSchema");
const { isValidObjectId, readText } = require("../Utils/validate");
const {
  broadcastQuizEvent,
  notifyQuizStaff,
  notifyQuizUser,
} = require("../Realtime/quizArena");

const MAX_POINTS_PER_ANSWER = 100;
// Staff release and grade questions; only students answer them.
const QUIZ_STAFF_ROLES = ["Admin", "Super_Admin", "Quiz_Master"];
const MAX_QUESTION_LENGTH = 2000;
const MAX_ANSWER_LENGTH = 2000;

/**
 * The live question is the active question of the current (active) session.
 * Scoping by session means a question left active in an older session can
 * never be served as the live one.
 */
async function findLiveQuestion() {
  const session = await Session.findOne({ isActive: true }).sort({ createdAt: -1 });
  if (!session) return null;
  return Question.findOne({ sessionId: session._id, isActive: true }).sort({ releasedAt: -1 });
}

async function getActiveQuestion(req, res) {
  try {
    const question = await findLiveQuestion();
    if (!question) {
      return res.status(200).json({ question: null, userAnswer: null });
    }

    const userAnswer = await Answer.findOne({
      questionId: question._id,
      userId: req.mongoUser._id,
    });

    return res.status(200).json({ question, userAnswer });
  } catch (error) {
    console.error("Get Active Question Error:", error);
    return res.status(500).json({ message: "Failed to fetch daily question" });
  }
}

async function createQuestion(req, res) {
  try {
    const body = req.body || {};
    // Already validated as an ObjectId by router.param("sessionId").
    const { sessionId } = req.params;

    const questionText = readText(body.questionText, {
      field: "questionText",
      max: MAX_QUESTION_LENGTH,
      required: true,
    });
    if (questionText.error) {
      return res.status(400).json({ message: questionText.error });
    }

    // Questions can only be released into the current session while it is live.
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }
    if (!session.isActive || session.status !== "Started") {
      return res.status(400).json({
        message: "Questions can only be released while the current session is started",
      });
    }

    // Mark previous active questions for this session as inactive
    await Question.updateMany({ sessionId, isActive: true }, { isActive: false });

    const question = await Question.create({
      // Stored as plain text; React escapes it when rendering.
      questionText: questionText.value,
      sessionId,
      releasedAt: new Date(),
      isActive: true,
      uploadedBy: req.mongoUser._id,
    });

    // The question travels in the event, so clients update without refetching.
    broadcastQuizEvent(req, {
      type: "question-released",
      sessionId: String(sessionId),
      question: {
        _id: String(question._id),
        questionText: question.questionText,
        releasedAt: question.releasedAt,
        isActive: true,
      },
    });

    return res.status(201).json({
      message: "Question released successfully",
      question,
    });
  } catch (error) {
    console.error("Create Question Error:", error);
    return res.status(500).json({ message: "Failed to release question" });
  }
}

async function submitAnswer(req, res) {
  try {
    if (QUIZ_STAFF_ROLES.includes(req.mongoUser.role)) {
      return res.status(403).json({ message: "Quiz staff grade answers and can't submit them" });
    }

    const body = req.body || {};
    const { questionId } = body;

    if (!questionId || body.answerText === undefined) {
      return res
        .status(400)
        .json({ message: "questionId and answerText are required" });
    }
    if (!isValidObjectId(questionId)) {
      return res.status(400).json({ message: "questionId is invalid" });
    }
    const answerText = readText(body.answerText, {
      field: "answerText",
      max: MAX_ANSWER_LENGTH,
      required: true,
    });
    if (answerText.error) {
      return res.status(400).json({ message: answerText.error });
    }

    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (!question.isActive) {
      return res.status(400).json({ message: "Submissions are closed for this question" });
    }

    // Answers are only accepted while the question's session is the live one.
    const session = await Session.findById(question.sessionId);
    if (!session || !session.isActive || session.status !== "Started") {
      return res.status(400).json({ message: "Submissions are closed for this question" });
    }

    // Block double submissions
    const existing = await Answer.findOne({
      questionId,
      userId: req.mongoUser._id,
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: "You have already answered this question today" });
    }

    // Calculate time taken from releasedAt timestamp (in seconds)
    const releasedAtTime = question.releasedAt ? new Date(question.releasedAt).getTime() : new Date(question.createdAt).getTime();
    const timeTaken = Math.round((Date.now() - releasedAtTime) / 1000);

    let answer;
    try {
      answer = await Answer.create({
        questionId,
        userId: req.mongoUser._id,
        answerText: answerText.value,
        timeTaken: isNaN(timeTaken) ? 0 : Math.max(0, timeTaken),
      });
    } catch (error) {
      // A concurrent duplicate submission hit the unique (questionId, userId) index.
      if (error.code === 11000) {
        return res
          .status(400)
          .json({ message: "You have already answered this question today" });
      }
      throw error;
    }

    // Only graders need to hear about other students' submissions.
    notifyQuizStaff(req, {
      type: "answer-submitted",
      sessionId: String(question.sessionId),
      questionId: String(question._id),
      answerId: String(answer._id),
    });

    return res.status(201).json({
      message: "Answer submitted successfully",
      answer,
    });
  } catch (error) {
    console.error("Submit Answer Error:", error);
    return res.status(500).json({ message: "Failed to submit answer" });
  }
}

async function getAnswersForGrading(req, res) {
  try {
    const activeQuestion = await findLiveQuestion();
    if (!activeQuestion) {
      return res.status(200).json([]);
    }

    const answers = await Answer.find({ questionId: activeQuestion._id })
      .populate("userId", "name email photoURL points")
      .sort({ createdAt: -1 });

    return res.status(200).json(answers);
  } catch (error) {
    console.error("Get Answers For Grading Error:", error);
    return res.status(500).json({ message: "Failed to fetch answers" });
  }
}

async function gradeAnswer(req, res) {
  try {
    const { id } = req.params;
    const { isCorrect, points } = req.body || {};

    if (typeof isCorrect !== "boolean") {
      return res.status(400).json({ message: "isCorrect must be true or false" });
    }
    // Points only matter for a correct answer; an incorrect one always scores 0.
    if (isCorrect && (!Number.isInteger(points) || points < 0 || points > MAX_POINTS_PER_ANSWER)) {
      return res.status(400).json({
        message: `points must be a whole number between 0 and ${MAX_POINTS_PER_ANSWER}`,
      });
    }

    const answer = await Answer.findById(id);
    if (!answer) {
      return res.status(404).json({ message: "Answer not found" });
    }

    const previousPoints = answer.isCorrect === true ? answer.pointsAwarded || 0 : 0;
    const newPoints = isCorrect ? points : 0;

    // Compare-and-set: only apply the grade if nobody changed this answer
    // since we read it. Two simultaneous grades can no longer both apply.
    const updatedAnswer = await Answer.findOneAndUpdate(
      { _id: answer._id, isCorrect: answer.isCorrect, pointsAwarded: answer.pointsAwarded },
      { $set: { isCorrect, pointsAwarded: newPoints } },
      { new: true }
    );
    if (!updatedAnswer) {
      return res.status(409).json({
        message: "This answer was just graded by someone else. Refresh and try again.",
      });
    }

    // Apply the difference atomically on the server, never below zero, so
    // grades for other answers of the same user cannot overwrite each other.
    const pointsDifference = newPoints - previousPoints;
    let studentPoints; // the student's new total, sent to them below
    if (pointsDifference !== 0) {
      const updatedUser = await User.findOneAndUpdate(
        { _id: answer.userId },
        [
          {
            $set: {
              points: {
                $max: [0, { $add: [{ $ifNull: ["$points", 0] }, pointsDifference] }],
              },
            },
          },
        ],
        { new: true, updatePipeline: true, projection: { points: 1 } }
      );
      if (updatedUser) studentPoints = updatedUser.points;
    }

    const populatedAnswer = await updatedAnswer.populate(
      "userId",
      "name email photoURL points"
    );

    // The grade is already saved; a failed lookup only drops the sessionId.
    const question = await Question.findById(answer.questionId, { sessionId: 1 }).catch(() => null);
    const gradedEvent = {
      sessionId: question ? String(question.sessionId) : null,
      questionId: String(answer.questionId),
      answerId: String(answer._id),
    };
    notifyQuizStaff(req, { type: "answer-graded", ...gradedEvent });
    // The student gets their own result directly, with no refetch needed.
    notifyQuizUser(req, answer.userId, {
      type: "my-answer-graded",
      ...gradedEvent,
      isCorrect: updatedAnswer.isCorrect,
      pointsAwarded: updatedAnswer.pointsAwarded,
      // New streak total for the Navbar; omitted when it did not change.
      ...(studentPoints !== undefined && { points: studentPoints }),
    });

    return res.status(200).json({
      message: "Answer graded successfully",
      answer: populatedAnswer,
    });
  } catch (error) {
    console.error("Grade Answer Error:", error);
    return res.status(500).json({ message: "Failed to grade answer" });
  }
}

module.exports = {
  getActiveQuestion,
  createQuestion,
  submitAnswer,
  getAnswersForGrading,
  gradeAnswer,
};
