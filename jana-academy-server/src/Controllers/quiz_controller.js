const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");
const { sanitizeText } = require("../Utils/sanitize");

async function getActiveQuestion(req, res) {
  try {
    const question = await Question.findOne({ isActive: true });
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
    const { questionText } = req.body;
    const sessionId = req.params.sessionId || req.body.sessionId;

    const sanitizedQuestion = sanitizeText(questionText);
    if (!sanitizedQuestion) {
      return res.status(400).json({ message: "questionText is invalid" });
    }
    if (!sessionId) {
      return res.status(400).json({ message: "sessionId is required" });
    }

    // Mark previous active questions for this session as inactive
    await Question.updateMany({ sessionId, isActive: true }, { isActive: false });

    const question = await Question.create({
      questionText: sanitizedQuestion,
      sessionId,
      releasedAt: new Date(),
      isActive: true,
      uploadedBy: req.mongoUser._id,
    });

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "question-released", sessionId, questionId: question._id });
    }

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
    const { questionId, answerText } = req.body;

    if (!questionId || !answerText) {
      return res
        .status(400)
        .json({ message: "questionId and answerText are required" });
    }

    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (!question.isActive) {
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

    const answer = await Answer.create({
      questionId,
      userId: req.mongoUser._id,
      answerText,
      timeTaken: isNaN(timeTaken) ? 0 : Math.max(0, timeTaken),
    });

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "answer-submitted", questionId, answerId: answer._id });
    }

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
    const activeQuestion = await Question.findOne({ isActive: true });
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
    const { isCorrect, points } = req.body;

    if (isCorrect === undefined || points === undefined) {
      return res
        .status(400)
        .json({ message: "isCorrect and points are required" });
    }

    const answer = await Answer.findById(id);
    if (!answer) {
      return res.status(404).json({ message: "Answer not found" });
    }

    // Avoid double grading the exact same correct status
    const previouslyCorrect = answer.isCorrect;
    const previousPoints = answer.pointsAwarded;

    answer.isCorrect = isCorrect;
    answer.pointsAwarded = isCorrect ? points : 0;
    await answer.save();

    // Adjust user points based on grading change
    const user = await User.findById(answer.userId);
    if (user) {
      let pointsDifference = 0;
      if (isCorrect) {
        // If corrected or updated
        pointsDifference = points - (previouslyCorrect ? previousPoints : 0);
      } else if (previouslyCorrect) {
        // If changed from correct to incorrect
        pointsDifference = -previousPoints;
      }

      if (pointsDifference !== 0) {
        user.points = Math.max(0, (user.points || 0) + pointsDifference);
        await user.save();
      }
    }

    const populatedAnswer = await answer.populate(
      "userId",
      "name email photoURL points"
    );

    const io = req.app.get("io");
    if (io) {
      io.to("quiz-arena-room").emit("quiz-event", { type: "answer-graded", answerId: answer._id, userId: answer.userId._id });
    }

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
