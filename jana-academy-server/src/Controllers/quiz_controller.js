const Question = require("../Schema/questionSchema");
const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");
const Session = require("../Schema/sessionSchema");
const crypto = require("crypto");
const { isValidObjectId, readText } = require("../Utils/validate");
const { readImage, sendKeyedImage } = require("../Utils/images");
const {
  QUESTION_TYPES,
  isQuizStaff,
  questionStatus,
  questionType,
  normalizeAnswer,
  sortQuestions,
  gradesVisible,
  questionForStaff,
  questionForPlayers,
  answerForStaff,
  answerForPlayer,
} = require("../Utils/quizRules");
const {
  notifyQuizStaff,
  notifyQuizPlayers,
  notifyQuizUser,
} = require("../Realtime/quizArena");
const {
  appliedPoints,
  unchangedFilter,
  changeUserPoints,
  settleVisiblePoints,
} = require("../Utils/quizPoints");

const MAX_POINTS_PER_ANSWER = 100;
const DEFAULT_POINTS = 10;
const MAX_QUESTION_LENGTH = 2000;
const MAX_KEY_LENGTH = 500;
const MAX_EXPLANATION_LENGTH = 2000;
const MAX_ANSWER_LENGTH = 2000;
const MAX_OPTION_LENGTH = 200;
const MAX_IMAGE_ALT_LENGTH = 300;
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;
const MAX_ACCEPTED_ANSWERS = 10;
const MIN_TIME_LIMIT = 5;
const MAX_TIME_LIMIT = 600;
// Answers sent this soon after a timed question's time is up still count,
// for players on slow connections. The question closes once it has passed.
const CLOSE_GRACE_MS = 2000;
// The most answers one group mark may cover.
const MAX_GROUP_SIZE = 500;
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
  const event = {
    type: "question-updated",
    sessionId: String(question.sessionId),
    totalQuestions,
    // Lets screens line their countdowns up with the server's clock.
    serverTime: Date.now(),
  };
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

  if (body.type !== undefined) {
    if (!QUESTION_TYPES.includes(body.type)) return { error: "type must be text or choice" };
    fields.type = body.type;
  }

  if (body.options !== undefined) {
    if (!Array.isArray(body.options)) return { error: "Options must be a list" };
    const options = [];
    for (const raw of body.options) {
      const option = readText(raw, { field: "Each option", max: MAX_OPTION_LENGTH, required: true });
      if (option.error) return { error: option.error };
      options.push(option.value);
    }
    if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
      return { error: `Give from ${MIN_OPTIONS} to ${MAX_OPTIONS} options` };
    }
    if (new Set(options.map(normalizeAnswer)).size !== options.length) {
      return { error: "Each option must be different" };
    }
    fields.options = options;
  }

  if (body.correctOption !== undefined) {
    if (!Number.isInteger(body.correctOption) || body.correctOption < 0) {
      return { error: "Choose which option is correct" };
    }
    fields.correctOption = body.correctOption;
  }

  if (body.acceptedAnswers !== undefined) {
    if (!Array.isArray(body.acceptedAnswers)) return { error: "Accepted answers must be a list" };
    const accepted = [];
    for (const raw of body.acceptedAnswers) {
      const one = readText(raw, { field: "Each accepted answer", max: MAX_KEY_LENGTH });
      if (one.error) return { error: one.error };
      if (one.value) accepted.push(one.value);
    }
    if (accepted.length > MAX_ACCEPTED_ANSWERS) {
      return { error: `List at most ${MAX_ACCEPTED_ANSWERS} other accepted answers` };
    }
    fields.acceptedAnswers = accepted;
  }

  if (body.image !== undefined) {
    // null removes the picture.
    if (body.image === null) {
      fields.image = null;
    } else {
      const image = readImage(body.image);
      if (image.error) return { error: image.error };
      fields.image = image.value;
    }
  }

  const imageAlt = readText(body.imageAlt, { field: "Picture description", max: MAX_IMAGE_ALT_LENGTH });
  if (imageAlt.error) return { error: imageAlt.error };
  if (imageAlt.value !== undefined) fields.imageAlt = imageAlt.value;

  if (body.timeLimit !== undefined) {
    const { timeLimit } = body;
    if (
      timeLimit !== null &&
      (!Number.isInteger(timeLimit) || timeLimit < MIN_TIME_LIMIT || timeLimit > MAX_TIME_LIMIT)
    ) {
      return {
        error: `The time limit must be a whole number of seconds from ${MIN_TIME_LIMIT} to ${MAX_TIME_LIMIT}`,
      };
    }
    fields.timeLimit = timeLimit;
  }
  return { fields };
}

/**
 * The fields to save for a question after `fields` are applied to `current`
 * ({} for a new one). A choice question needs its options and which one is
 * correct, and its answer is that option's text; a typed-answer question has
 * no options. A null time limit removes it. Returns `{ set, unset }`, or
 * `{ error }`.
 */
function shapeQuestion(current, fields) {
  const set = { ...fields, type: fields.type ?? questionType(current) };
  const unset = {};
  if (set.type === "choice") {
    const options = fields.options ?? current.options ?? [];
    const correctOption = fields.correctOption ?? current.correctOption;
    if (options.length < MIN_OPTIONS) {
      return { error: `Give from ${MIN_OPTIONS} to ${MAX_OPTIONS} options` };
    }
    if (!Number.isInteger(correctOption) || correctOption >= options.length) {
      return { error: "Choose which option is correct" };
    }
    Object.assign(set, { options, correctOption, answer: options[correctOption] });
    delete set.acceptedAnswers;
    unset.acceptedAnswers = "";
  } else {
    delete set.options;
    delete set.correctOption;
    unset.options = "";
    unset.correctOption = "";
  }
  if (set.timeLimit === null) {
    delete set.timeLimit;
    unset.timeLimit = "";
  }
  if (set.image !== undefined) {
    if (set.image === null) {
      Object.assign(unset, { imageUrl: "", imageKey: "", imageAlt: "" });
      delete set.imageAlt;
    } else {
      // A new key gives the new picture a new address.
      Object.assign(set, { imageUrl: set.image, imageKey: crypto.randomBytes(12).toString("hex") });
    }
    delete set.image;
  }
  if (set.imageAlt === "") {
    delete set.imageAlt;
    unset.imageAlt = "";
  }
  return { set, unset };
}

const sameList = (a = [], b = []) => a.length === b.length && a.every((item, i) => item === b[i]);

const closeTimers = new Map();

/**
 * Closes a timed question once its time and the grace period are up, unless
 * it was closed by hand first. Timers live in this process only; see
 * resumeAutoCloses for restarts.
 */
function scheduleAutoClose(app, question) {
  if (!question.closesAt) return;
  const id = String(question._id);
  clearTimeout(closeTimers.get(id));
  const delay = Math.max(0, new Date(question.closesAt).getTime() + CLOSE_GRACE_MS - Date.now());
  const timer = setTimeout(() => {
    closeTimers.delete(id);
    closeWhenTimeIsUp(app, id).catch((error) => console.error("Auto-close Question Error:", error));
  }, delay);
  // A pending close never keeps the process alive on its own.
  if (typeof timer.unref === "function") timer.unref();
  closeTimers.set(id, timer);
}

function cancelAutoClose(id) {
  clearTimeout(closeTimers.get(String(id)));
  closeTimers.delete(String(id));
}

/** Closes the question if it is still open, and tells everyone. */
async function closeWhenTimeIsUp(app, id) {
  const closed = await Question.findOneAndUpdate(
    { _id: id, status: "open" },
    { $set: { status: "closed", isActive: false, closedAt: new Date() } },
    { new: true }
  );
  if (closed) await announceQuestion({ app }, closed);
  return closed;
}

/** After a restart, sets the timers again for timed questions still open. */
async function resumeAutoCloses(app) {
  const open = await Question.find({ status: "open", closesAt: { $ne: null } });
  for (const question of open) scheduleAutoClose(app, question);
  return open.length;
}

/** When a timed question opened now stops taking answers; undefined without a limit. */
function closingTime(timeLimit, openedAt) {
  return Number.isInteger(timeLimit) ? new Date(openedAt.getTime() + timeLimit * 1000) : undefined;
}

async function getActiveQuestion(req, res) {
  try {
    const session = await Session.findOne({ isActive: true }).sort({ createdAt: -1 });
    const question = session && session.status === "Started" ? await findCurrentQuestion(session) : null;
    const serverTime = Date.now();
    if (!question) {
      return res.status(200).json({ question: null, userAnswer: null, serverTime });
    }

    if (isQuizStaff(req.mongoUser)) {
      return res.status(200).json({ question: questionForStaff(question), userAnswer: null, serverTime });
    }

    const answer = await Answer.findOne({
      questionId: question._id,
      userId: req.mongoUser._id,
    });
    return res.status(200).json({
      serverTime,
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
    const shape = shapeQuestion({}, read.fields);
    if (shape.error) {
      return res.status(400).json({ message: shape.error });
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
        ...shape.set,
        points: shape.set.points ?? DEFAULT_POINTS,
        sessionId,
        order,
        uploadedBy: req.mongoUser._id,
        ...(open
          ? {
              status: "open",
              isActive: true,
              openedAt: now,
              releasedAt: now,
              closesAt: closingTime(shape.set.timeLimit, now),
            }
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
      scheduleAutoClose(req.app, question);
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
    if (status !== "draft") {
      // What players have seen stays as they saw it.
      if (fields.questionText !== undefined && fields.questionText !== question.questionText) {
        return res.status(409).json({
          message: "Players have seen this question, so its wording can't be changed",
        });
      }
      if (fields.type !== undefined && fields.type !== questionType(question)) {
        return res.status(409).json({
          message: "Players have seen this question, so its type can't be changed",
        });
      }
      if (fields.options !== undefined && !sameList(fields.options, question.options)) {
        return res.status(409).json({
          message: "Players have seen these options, so they can't be changed",
        });
      }
      if (fields.timeLimit !== undefined && (fields.timeLimit ?? null) !== (question.timeLimit ?? null)) {
        return res.status(409).json({
          message: "This question has been asked, so its time limit can't be changed",
        });
      }
      if (fields.image !== undefined) {
        return res.status(409).json({
          message: "Players have seen this question, so its picture can't be changed",
        });
      }
    }

    const shape = shapeQuestion(question, fields);
    if (shape.error) {
      return res.status(400).json({ message: shape.error });
    }

    // Only if nobody opened, closed or revealed it since we read it.
    const updated = await Question.findOneAndUpdate(
      { _id: question._id, status: question.status ?? { $exists: false } },
      { $set: shape.set, ...(Object.keys(shape.unset).length > 0 && { $unset: shape.unset }) },
      { new: true }
    );
    if (!updated) {
      return res.status(409).json({ message: "This question just changed. Refresh and try again." });
    }

    // A corrected key or new points re-mark the answers already picked.
    if (
      questionType(updated) === "choice" &&
      status !== "draft" &&
      (updated.correctOption !== question.correctOption || updated.points !== question.points)
    ) {
      await remarkChoiceAnswers(req, updated);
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
    const closesAt = closingTime(question.timeLimit, now);
    let opened;
    try {
      opened = await Question.findOneAndUpdate(
        { _id: question._id, status: "draft" },
        {
          $set: {
            status: "open",
            isActive: true,
            openedAt: now,
            releasedAt: now,
            ...(closesAt && { closesAt }),
          },
        },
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
    scheduleAutoClose(req.app, opened);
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

    cancelAutoClose(closed._id);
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

    // Answers stopped when the question closed, so these counts are final.
    let choiceCounts;
    if (questionType(question) === "choice") {
      const picks = await Answer.aggregate([
        { $match: { questionId: question._id } },
        { $group: { _id: "$choice", count: { $sum: 1 } } },
      ]);
      choiceCounts = (question.options || []).map((_, index) => {
        const pick = picks.find((p) => p._id === index);
        return pick ? pick.count : 0;
      });
    }

    const revealed = await Question.findOneAndUpdate(
      { _id: question._id, status: "closed" },
      { $set: { status: "revealed", revealedAt: new Date(), ...(choiceCounts && { choiceCounts }) } },
      { new: true }
    );
    if (!revealed) {
      return res.status(409).json({ message: "This question just changed. Refresh and try again." });
    }

    await announceQuestion(req, revealed);
    // Players can see these marks now, so their points count. The reveal is
    // saved either way; ending the quiz settles anything missed here.
    try {
      await settleVisiblePoints({ questionId: revealed._id });
    } catch (error) {
      console.error("Reveal: failed to add players' points:", error);
    }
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

    if (!questionId) {
      return res.status(400).json({ message: "questionId is required" });
    }
    if (!isValidObjectId(questionId)) {
      return res.status(400).json({ message: "questionId is invalid" });
    }

    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (questionStatus(question) !== "open") {
      return res.status(400).json({ message: "Answers are closed for this question" });
    }
    if (question.closesAt && Date.now() > new Date(question.closesAt).getTime() + CLOSE_GRACE_MS) {
      return res.status(400).json({ message: "Time's up: this question has stopped taking answers" });
    }

    // What the player sent: an option for a choice question, marked at once
    // (players still only see the mark at the reveal), or typed text.
    let sent;
    if (questionType(question) === "choice") {
      const { choice } = body;
      const options = question.options || [];
      if (!Number.isInteger(choice) || choice < 0 || choice >= options.length) {
        return res.status(400).json({ message: "Choose one of the options" });
      }
      const isCorrect = choice === question.correctOption;
      const points = Number.isInteger(question.points) ? question.points : DEFAULT_POINTS;
      sent = { answerText: options[choice], choice, isCorrect, pointsAwarded: isCorrect ? points : 0 };
    } else {
      if (body.answerText === undefined) {
        return res.status(400).json({ message: "questionId and answerText are required" });
      }
      const answerText = readText(body.answerText, {
        field: "answerText",
        max: MAX_ANSWER_LENGTH,
        required: true,
      });
      if (answerText.error) {
        return res.status(400).json({ message: answerText.error });
      }
      sent = { answerText: answerText.value };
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
        ...sent,
        questionId,
        userId: req.mongoUser._id,
        timeTaken: isNaN(timeTaken) ? 0 : Math.max(0, timeTaken),
        pointsApplied: 0,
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
    notifyQuizStaff(req, {
      type: "answer-submitted",
      sessionId: String(question.sessionId),
      questionId: String(question._id),
      answer: { ...answerForStaff(answer), userId: { _id: String(_id), name, email, photoURL } },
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

/**
 * Marks one answer, but only if nobody changed it since it was read, and
 * moves the student's total by what now counts: the points join it only once
 * the student may see the mark (see Utils/quizPoints.js). Returns the saved
 * answer and the student's new total (undefined if unchanged), or null if
 * the answer changed meanwhile.
 */
async function applyGrade(answer, isCorrect, pointsAwarded, visible) {
  const applied = appliedPoints(answer);
  const pointsApplied = visible ? pointsAwarded : 0;
  const saved = await Answer.findOneAndUpdate(
    unchangedFilter(answer),
    { $set: { isCorrect, pointsAwarded, pointsApplied } },
    { new: true }
  );
  if (!saved) return null;
  const points =
    pointsApplied !== applied ? await changeUserPoints(answer.userId, pointsApplied - applied) : undefined;
  return { answer: saved, points };
}

/** Tells graders about a mark, and the student too once they may see it. */
function announceGrade(req, question, answer, points, visible) {
  const gradedEvent = {
    sessionId: question ? String(question.sessionId) : null,
    questionId: String(answer.questionId),
    answerId: String(answer._id),
    isCorrect: answer.isCorrect,
    pointsAwarded: answer.pointsAwarded,
  };
  notifyQuizStaff(req, { type: "answer-graded", ...gradedEvent });
  // Before the reveal the student finds out with everyone else.
  if (visible) {
    notifyQuizUser(req, answer.userId, {
      type: "my-answer-graded",
      ...gradedEvent,
      // New points total for the Navbar; omitted when it did not change.
      ...(points !== undefined && { points }),
    });
  }
}

/**
 * Whether players may see marks for this question now. Call it after reading
 * the answers, with the question as read after them too: a reveal or the end
 * of the quiz is saved before its points are added, so if an answer read
 * earlier already has them, this sees the marks as visible.
 */
async function marksVisible(question) {
  if (!question) return false;
  const session = await Session.findById(question.sessionId, { status: 1 });
  return gradesVisible(question, session);
}

/** marksVisible for a question read afresh, for callers that read it before the answers. */
async function marksVisibleNow(questionId) {
  return marksVisible(await Question.findById(questionId));
}

/** Reads `isCorrect` and `points` for a mark; returns `{ error }` if invalid. */
function readGrade(body) {
  const { isCorrect, points } = body || {};
  if (typeof isCorrect !== "boolean") {
    return { error: "isCorrect must be true or false" };
  }
  // Points only matter for a correct answer; an incorrect one always scores 0.
  if (isCorrect && (!Number.isInteger(points) || points < 0 || points > MAX_POINTS_PER_ANSWER)) {
    return { error: `points must be a whole number between 0 and ${MAX_POINTS_PER_ANSWER}` };
  }
  return { isCorrect, pointsAwarded: isCorrect ? points : 0 };
}

const AUTO_MARKED = "Multiple-choice answers are marked automatically";

async function gradeAnswer(req, res) {
  try {
    const { id } = req.params;
    const grade = readGrade(req.body);
    if (grade.error) {
      return res.status(400).json({ message: grade.error });
    }

    const answer = await Answer.findById(id);
    if (!answer) {
      return res.status(404).json({ message: "Answer not found" });
    }

    const question = await Question.findById(answer.questionId);
    if (question && questionType(question) === "choice") {
      return res.status(409).json({ message: AUTO_MARKED });
    }
    const visible = await marksVisible(question);

    // Compare-and-set: two simultaneous grades can never both apply.
    const result = await applyGrade(answer, grade.isCorrect, grade.pointsAwarded, visible);
    if (!result) {
      return res.status(409).json({
        message: "This answer was just graded by someone else. Refresh and try again.",
      });
    }

    const populatedAnswer = await result.answer.populate("userId", `${STUDENT_FIELDS} points`);
    announceGrade(req, question, result.answer, result.points, visible);

    return res.status(200).json({
      message: "Answer graded successfully",
      answer: answerForStaff(populatedAnswer),
    });
  } catch (error) {
    console.error("Grade Answer Error:", error);
    return res.status(500).json({ message: "Failed to grade answer" });
  }
}

/**
 * Gives the same mark to several answers to one question at once, such as
 * every answer reading "Rangoon". Answers someone else changed meanwhile
 * are left as they are and counted in `skipped`.
 */
async function gradeAnswers(req, res) {
  try {
    const { id } = req.params;
    const grade = readGrade(req.body);
    if (grade.error) {
      return res.status(400).json({ message: grade.error });
    }
    const { answerIds } = req.body || {};
    if (
      !Array.isArray(answerIds) ||
      answerIds.length === 0 ||
      answerIds.length > MAX_GROUP_SIZE ||
      !answerIds.every(isValidObjectId)
    ) {
      return res.status(400).json({
        message: `answerIds must list from 1 to ${MAX_GROUP_SIZE} answers`,
      });
    }

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    if (questionType(question) === "choice") {
      return res.status(409).json({ message: AUTO_MARKED });
    }

    const answers = await Answer.find({ _id: { $in: answerIds }, questionId: question._id });
    const visible = await marksVisibleNow(question._id);

    const graded = [];
    let skipped = answerIds.length - answers.length;
    for (const answer of answers) {
      if (answer.isCorrect === grade.isCorrect && answer.pointsAwarded === grade.pointsAwarded) {
        graded.push(answer);
        continue;
      }
      const result = await applyGrade(answer, grade.isCorrect, grade.pointsAwarded, visible);
      if (!result) {
        skipped += 1;
        continue;
      }
      announceGrade(req, question, result.answer, result.points, visible);
      graded.push(result.answer);
    }

    return res.status(200).json({
      message: skipped > 0 ? `Marked ${graded.length}; ${skipped} changed meanwhile` : `Marked ${graded.length}`,
      answers: graded.map((a) => ({
        _id: String(a._id),
        isCorrect: a.isCorrect,
        pointsAwarded: a.pointsAwarded,
      })),
      skipped,
    });
  } catch (error) {
    console.error("Grade Answers Error:", error);
    return res.status(500).json({ message: "Failed to mark the answers" });
  }
}

/**
 * Marks a choice question's answers again from its correct option and
 * points, after the quiz master changed either. Answers that keep changing
 * are logged and left; the next change re-marks them.
 */
async function remarkChoiceAnswers(req, question) {
  const answers = await Answer.find({ questionId: question._id });
  const visible = await marksVisibleNow(question._id);
  const points = Number.isInteger(question.points) ? question.points : DEFAULT_POINTS;
  let missed = 0;
  for (const answer of answers) {
    const isCorrect = answer.choice === question.correctOption;
    const pointsAwarded = isCorrect ? points : 0;
    if (answer.isCorrect === isCorrect && answer.pointsAwarded === pointsAwarded) continue;
    const result = await applyGrade(answer, isCorrect, pointsAwarded, visible);
    if (!result) {
      missed += 1;
      continue;
    }
    announceGrade(req, question, result.answer, result.points, visible);
  }
  if (missed > 0) console.error(`Re-mark: ${missed} answer(s) changed meanwhile and were left`);
}

/**
 * A question's picture. Public, because an <img> sends no sign-in, but only
 * with the key from the picture's address, which staff get with the question
 * and players only once the question is asked.
 */
async function getQuestionImage(req, res) {
  try {
    const question = await Question.findById(req.params.id).select("+imageUrl imageKey");
    const key = typeof req.query.k === "string" ? req.query.k : "";
    if (!question || !question.imageKey || !question.imageUrl || key !== question.imageKey) {
      return res.status(404).json({ message: "Image not found" });
    }
    return sendKeyedImage(res, question.imageUrl);
  } catch (error) {
    console.error("Get Question Image Error:", error);
    return res.status(500).json({ message: "Failed to load the picture" });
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
  gradeAnswers,
  resumeAutoCloses,
  gradeAnswer,
  getQuestionImage,
};
