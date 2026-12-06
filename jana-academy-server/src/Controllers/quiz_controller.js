const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");
const Session = require("../Schema/sessionSchema");
const { isValidObjectId, readText } = require("../Utils/validate");
const {
  isQuizStaff,
  questionStatus,
  sortQuestions,
  gradesVisible,
  questionForStaff,
  questionForPlayers,
  answerForPlayer,
} = require("../Utils/quizRules");
const {
  notifyQuizStaff,
  notifyQuizPlayers,
  notifyQuizUser,
} = require("../Realtime/quizArena");

const MAX_POINTS_PER_ANSWER = 100;
const DEFAULT_POINTS = 10;
const MAX_QUESTION_LENGTH = 2000;
const MAX_KEY_LENGTH = 500;
const MAX_EXPLANATION_LENGTH = 2000;
const MAX_ANSWER_LENGTH = 2000;
// What graders see of the student behind each answer.
const STUDENT_FIELDS = "name email photoURL";

const isDuplicateKey = (error) => error && error.code === 11000;

/**
 * The question on players' screens in this session: the one opened most
 * recently. Sessions from before the quiz loop existed have no
 * currentQuestionId; their live question is the active one.
 */
async function findCurrentQuestion(session) {
  if (session.currentQuestionId) {
    const question = await Question.findById(session.currentQuestionId);
    return question && questionStatus(question) !== "draft" ? question : null;
  }
  return Question.findOne({ sessionId: session._id, isActive: true }).sort({ releasedAt: -1 });
}

/**
 * Sends a changed question to everyone who may see it: the full question to
 * quiz staff, and the player view to everyone else once it has been asked.
 */
async function announceQuestion(req, question) {
  const totalQuestions = await Question.countDocuments({ sessionId: question.sessionId });
  const event = { type: "question-updated", sessionId: String(question.sessionId), totalQuestions };
  notifyQuizStaff(req, { ...event, question: questionForStaff(question) });
  if (questionStatus(question) !== "draft") {
    notifyQuizPlayers(req, { ...event, question: questionForPlayers(question) });
  }
}

/**
 * Reads the question fields a quiz master may set. Fields not sent are left
 * out; empty text clears the answer or explanation.
 */
function readQuestionFields(body, { requireText }) {
  const fields = {};
  const text = readText(body.questionText, {
    field: "Question",
    max: MAX_QUESTION_LENGTH,
    required: requireText,
  });
  if (text.error) return { error: text.error };
  if (text.value !== undefined) fields.questionText = text.value;

  const answer = readText(body.answer, { field: "Answer", max: MAX_KEY_LENGTH });
  if (answer.error) return { error: answer.error };
  if (answer.value !== undefined) fields.answer = answer.value;

  const explanation = readText(body.explanation, {
    field: "Explanation",
    max: MAX_EXPLANATION_LENGTH,
  });
  if (explanation.error) return { error: explanation.error };
  if (explanation.value !== undefined) fields.explanation = explanation.value;

  if (body.points !== undefined) {
    const { points } = body;
    if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS_PER_ANSWER) {
      return { error: `Points must be a whole number from 0 to ${MAX_POINTS_PER_ANSWER}` };
    }
    fields.points = points;
  }
  return { fields };
}

async function getActiveQuestion(req, res) {
  try {
    const session = await Session.findOne({ isActive: true }).sort({ createdAt: -1 });
    const question = session && session.status === "Started" ? await findCurrentQuestion(session) : null;
    if (!question) {
      return res.status(200).json({ question: null, userAnswer: null });
    }

    if (isQuizStaff(req.mongoUser)) {
      return res.status(200).json({ question: questionForStaff(question), userAnswer: null });
    }

    const answer = await Answer.findOne({
      questionId: question._id,
      userId: req.mongoUser._id,
    });
    return res.status(200).json({
      question: questionForPlayers(question),
      userAnswer: answer ? answerForPlayer(answer, gradesVisible(question, session)) : null,
    });
  } catch (error) {
    console.error("Get Active Question Error:", error);
    return res.status(500).json({ message: "Failed to fetch the live question" });
  }
}

/**
 * Adds a question to the current session: as a draft to ask later, or
 * opened at once (`open: true`) while the quiz is running.
 */
async function addQuestion(req, res, { forceOpen = false } = {}) {
  try {
    const body = req.body || {};
    // Already validated as an ObjectId by router.param("sessionId").
    const { sessionId } = req.params;

    const read = readQuestionFields(body, { requireText: true });
    if (read.error) {
      return res.status(400).json({ message: read.error });
    }
    const open = forceOpen || body.open === true;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }
    if (!session.isActive || session.status === "Ended") {
      return res.status(400).json({
        message: "Questions can only be added to the current quiz before it ends",
      });
    }
    if (open) {
      if (session.status !== "Started") {
        return res.status(400).json({ message: "Start the quiz before opening a question" });
      }
      if (await Question.exists({ sessionId, status: "open" })) {
        return res.status(409).json({ message: "Close the open question first" });
      }
    }

    // New questions go to the end of the list.
    const last = await Question.findOne({ sessionId }).sort({ order: -1 }).select({ order: 1 });
    const order = (last && Number.isFinite(last.order) ? last.order : 0) + 1;
    const now = new Date();

    let question;
    try {
      question = await Question.create({
        // Stored as plain text; React escapes it when rendering.
        ...read.fields,
        points: read.fields.points ?? DEFAULT_POINTS,
        sessionId,
        order,
        uploadedBy: req.mongoUser._id,
        ...(open
          ? { status: "open", isActive: true, openedAt: now, releasedAt: now }
          : { status: "draft", isActive: false }),
      });
    } catch (error) {
      // Another question was opened at the same moment.
      if (isDuplicateKey(error)) {
        return res.status(409).json({ message: "Close the open question first" });
      }
      throw error;
    }

    if (open) {
      await Session.updateOne({ _id: sessionId }, { currentQuestionId: question._id });
    }
    await announceQuestion(req, question);

    return res.status(201).json({
      message: open ? "Question opened" : "Question added",
      question: questionForStaff(question),
    });
  } catch (error) {
    console.error("Add Question Error:", error);
    return res.status(500).json({ message: "Failed to add the question" });
  }
}

/** POST /sessions/:sessionId/questions: a draft, or `open: true` to ask it now. */
const createQuestion = (req, res) => addQuestion(req, res);

/** POST /sessions/:sessionId/question: the older "release now" route. */
const releaseQuestion = (req, res) => addQuestion(req, res, { forceOpen: true });

async function updateQuestion(req, res) {
  try {
    const { id } = req.params;
    const read = readQuestionFields(req.body || {}, { requireText: false });
    if (read.error) {
      return res.status(400).json({ message: read.error });
    }
    const { fields } = read;
    if (Object.keys(fields).length === 0) {
      return res.status(400).json({ message: "Nothing to change" });
    }

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    const status = questionStatus(question);
    if (status === "revealed") {
      return res.status(409).json({
        message: "The answer has been revealed, so this question can't be changed",
      });
    }
    if (
      fields.questionText !== undefined &&
      fields.questionText !== question.questionText &&
      status !== "draft"
    ) {
      return res.status(409).json({
        message: "Players have seen this question, so its wording can't be changed",
      });
    }

    // Only if nobody opened, closed or revealed it since we read it.
    const updated = await Question.findOneAndUpdate(
      { _id: question._id, status: question.status ?? { $exists: false } },
      { $set: fields },
      { new: true }
    );
    if (!updated) {
      return res.status(409).json({ message: "This question just changed. Refresh and try again." });
    }

    await announceQuestion(req, updated);
    return res.status(200).json({ message: "Question saved", question: questionForStaff(updated) });
  } catch (error) {
    console.error("Update Question Error:", error);
    return res.status(500).json({ message: "Failed to save the question" });
  }
}

async function deleteQuestion(req, res) {
  try {
    const { id } = req.params;
    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    if (questionStatus(question) !== "draft") {
      return res.status(409).json({ message: "Only questions that haven't been asked can be deleted" });
    }

    const result = await Question.deleteOne({ _id: question._id, status: "draft" });
    if (result.deletedCount === 0) {
      return res.status(409).json({ message: "This question was just opened. Refresh and try again." });
    }

    const totalQuestions = await Question.countDocuments({ sessionId: question.sessionId });
    notifyQuizStaff(req, {
      type: "question-deleted",
      sessionId: String(question.sessionId),
      questionId: String(question._id),
      totalQuestions,
    });
    return res.status(200).json({ message: "Question deleted" });
  } catch (error) {
    console.error("Delete Question Error:", error);
    return res.status(500).json({ message: "Failed to delete the question" });
  }
}

/** Moves a draft one place up or down among the drafts. */
async function moveQuestion(req, res) {
  try {
    const { id } = req.params;
    const { direction } = req.body || {};
    if (direction !== "up" && direction !== "down") {
      return res.status(400).json({ message: "direction must be up or down" });
    }

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    if (questionStatus(question) !== "draft") {
      return res.status(409).json({ message: "Only questions that haven't been asked can be moved" });
    }

    const drafts = sortQuestions(await Question.find({ sessionId: question.sessionId, status: "draft" }));
    const from = drafts.findIndex((q) => String(q._id) === String(question._id));
    const to = direction === "up" ? from - 1 : from + 1;
    if (from === -1 || to < 0 || to >= drafts.length) {
      return res.status(200).json({ message: "Question is already there", orders: [] });
    }

    // Number the drafts afresh, so equal or missing orders can't stall a move.
    [drafts[from], drafts[to]] = [drafts[to], drafts[from]];
    const orders = drafts.map((q, index) => ({ _id: String(q._id), order: index + 1 }));
    await Question.bulkWrite(
      orders.map(({ _id, order }) => ({
        updateOne: { filter: { _id, status: "draft" }, update: { $set: { order } } },
      }))
    );

    notifyQuizStaff(req, { type: "drafts-reordered", sessionId: String(question.sessionId), orders });
    return res.status(200).json({ message: "Question moved", orders });
  } catch (error) {
    console.error("Move Question Error:", error);
    return res.status(500).json({ message: "Failed to move the question" });
  }
}

/** Puts a draft on players' screens and starts taking answers. */
async function openQuestion(req, res) {
  try {
    const { id } = req.params;
    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    if (questionStatus(question) !== "draft") {
      return res.status(409).json({ message: "This question has already been asked" });
    }

    const session = await Session.findById(question.sessionId);
    if (!session || !session.isActive || session.status !== "Started") {
      return res.status(400).json({ message: "Start the quiz before opening a question" });
    }
    if (await Question.exists({ sessionId: session._id, status: "open" })) {
      return res.status(409).json({ message: "Close the open question first" });
    }

    const now = new Date();
    let opened;
    try {
      opened = await Question.findOneAndUpdate(
        { _id: question._id, status: "draft" },
        { $set: { status: "open", isActive: true, openedAt: now, releasedAt: now } },
        { new: true }
      );
    } catch (error) {
      if (isDuplicateKey(error)) {
        return res.status(409).json({ message: "Close the open question first" });
      }
      throw error;
    }
    if (!opened) {
      return res.status(409).json({ message: "This question was just opened by someone else" });
    }

    await Session.updateOne({ _id: session._id }, { currentQuestionId: opened._id });
    await announceQuestion(req, opened);
    return res.status(200).json({ message: "Question opened", question: questionForStaff(opened) });
  } catch (error) {
    console.error("Open Question Error:", error);
    return res.status(500).json({ message: "Failed to open the question" });
  }
}

/** Stops taking answers. The question stays on players' screens. */
async function closeQuestion(req, res) {
  try {
    const { id } = req.params;
    const closed = await Question.findOneAndUpdate(
      { _id: id, status: "open" },
      { $set: { status: "closed", isActive: false, closedAt: new Date() } },
      { new: true }
    );
    if (!closed) {
      const exists = await Question.exists({ _id: id });
      return exists
        ? res.status(409).json({ message: "This question isn't taking answers" })
        : res.status(404).json({ message: "Question not found" });
    }

    await announceQuestion(req, closed);
    return res.status(200).json({ message: "Answers closed", question: questionForStaff(closed) });
  } catch (error) {
    console.error("Close Question Error:", error);
    return res.status(500).json({ message: "Failed to close the question" });
  }
}

/**
 * Tells each player whose answer has been marked how it went, now that the
 * marks are visible. The reveal is already saved, so a failure is only logged.
 */
async function tellPlayersTheirMarks(req, question) {
  try {
    const marked = await Answer.find(
      { questionId: question._id, isCorrect: { $ne: null } },
      { userId: 1, isCorrect: 1, pointsAwarded: 1 }
    );
    if (marked.length === 0) return;
    const users = await User.find({ _id: { $in: marked.map((a) => a.userId) } }, { points: 1 });
    const totals = new Map(users.map((u) => [String(u._id), u.points]));
    for (const answer of marked) {
      const points = totals.get(String(answer.userId));
      notifyQuizUser(req, answer.userId, {
        type: "my-answer-graded",
        sessionId: String(question.sessionId),
        questionId: String(question._id),
        answerId: String(answer._id),
        isCorrect: answer.isCorrect,
        pointsAwarded: answer.pointsAwarded || 0,
        ...(typeof points === "number" && { points }),
      });
    }
  } catch (error) {
    console.error("Reveal: failed to send players their marks:", error);
  }
}

/** Shows players the answer, the explanation and their marks. */
async function revealQuestion(req, res) {
  try {
    const { id } = req.params;
    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    const status = questionStatus(question);
    if (status === "open") {
      return res.status(409).json({ message: "Close answers before revealing the answer" });
    }
    if (status === "revealed") {
      return res.status(409).json({ message: "This answer has already been revealed" });
    }
    if (status !== "closed" || !question.status) {
      return res.status(409).json({ message: "This question can't be revealed" });
    }
    if (!question.answer) {
      return res.status(400).json({ message: "Add the answer before revealing it" });
    }

    const revealed = await Question.findOneAndUpdate(
      { _id: question._id, status: "closed" },
      { $set: { status: "revealed", revealedAt: new Date() } },
      { new: true }
    );
    if (!revealed) {
      return res.status(409).json({ message: "This question just changed. Refresh and try again." });
    }

    await announceQuestion(req, revealed);
    // After the quiz has ended players could already see their marks.
    const session = await Session.findById(revealed.sessionId, { status: 1 });
    if (session && session.status !== "Ended") {
      await tellPlayersTheirMarks(req, revealed);
    }
    return res.status(200).json({ message: "Answer revealed", question: questionForStaff(revealed) });
  } catch (error) {
    console.error("Reveal Question Error:", error);
    return res.status(500).json({ message: "Failed to reveal the answer" });
  }
}

async function submitAnswer(req, res) {
  try {
    if (isQuizStaff(req.mongoUser)) {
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

    if (questionStatus(question) !== "open") {
      return res.status(400).json({ message: "Answers are closed for this question" });
    }

    // Answers are only accepted while the question's session is the live one.
    const session = await Session.findById(question.sessionId);
    if (!session || !session.isActive || session.status !== "Started") {
      return res.status(400).json({ message: "Answers are closed for this question" });
    }

    // Block double submissions
    const existing = await Answer.findOne({
      questionId,
      userId: req.mongoUser._id,
    });
    if (existing) {
      return res.status(400).json({ message: "You've already answered this question" });
    }

    // Seconds since the question opened.
    const openedAt = new Date(question.releasedAt || question.openedAt || question.createdAt).getTime();
    const timeTaken = Math.round((Date.now() - openedAt) / 1000);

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
      if (isDuplicateKey(error)) {
        return res.status(400).json({ message: "You've already answered this question" });
      }
      throw error;
    }

    // The answer travels in the event, so graders' lists grow without a refetch.
    const { _id, name, email, photoURL } = req.mongoUser;
    const plainAnswer = typeof answer.toObject === "function" ? answer.toObject() : { ...answer };
    notifyQuizStaff(req, {
      type: "answer-submitted",
      sessionId: String(question.sessionId),
      questionId: String(question._id),
      answer: { ...plainAnswer, userId: { _id: String(_id), name, email, photoURL } },
    });

    return res.status(201).json({
      message: "Answer submitted successfully",
      answer: answerForPlayer(answer, false),
    });
  } catch (error) {
    console.error("Submit Answer Error:", error);
    return res.status(500).json({ message: "Failed to submit answer" });
  }
}

/** Answers to the live session's current question (Manage Website's quiz tab). */
async function getAnswersForGrading(req, res) {
  try {
    const session = await Session.findOne({ isActive: true }).sort({ createdAt: -1 });
    const question = session ? await findCurrentQuestion(session) : null;
    if (!question) {
      return res.status(200).json([]);
    }

    const answers = await Answer.find({ questionId: question._id })
      .populate("userId", `${STUDENT_FIELDS} points`)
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

    const populatedAnswer = await updatedAnswer.populate("userId", `${STUDENT_FIELDS} points`);

    // The grade is already saved; a failed lookup only drops the sessionId
    // and holds the student's own notice back until the reveal.
    const question = await Question.findById(answer.questionId).catch(() => null);
    const session = question
      ? await Session.findById(question.sessionId, { status: 1 }).catch(() => null)
      : null;
    const gradedEvent = {
      sessionId: question ? String(question.sessionId) : null,
      questionId: String(answer.questionId),
      answerId: String(answer._id),
      isCorrect: updatedAnswer.isCorrect,
      pointsAwarded: updatedAnswer.pointsAwarded,
    };
    notifyQuizStaff(req, { type: "answer-graded", ...gradedEvent });
    // Before the reveal the student finds out with everyone else.
    if (question && gradesVisible(question, session)) {
      notifyQuizUser(req, answer.userId, {
        type: "my-answer-graded",
        ...gradedEvent,
        // New points total for the Navbar; omitted when it did not change.
        ...(studentPoints !== undefined && { points: studentPoints }),
      });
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
  findCurrentQuestion,
  getActiveQuestion,
  createQuestion,
  releaseQuestion,
  updateQuestion,
  deleteQuestion,
  moveQuestion,
  openQuestion,
  closeQuestion,
  revealQuestion,
  submitAnswer,
  getAnswersForGrading,
  gradeAnswer,
};
