const mongoose = require("mongoose");

// See Utils/quizRules.js for how a question moves through these.
const QUESTION_STATUSES = ["draft", "open", "closed", "revealed"];
const QUESTION_TYPES = ["text", "choice"];

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: true,
    },
    // No default: questions saved before statuses existed have none, and a
    // default would be applied to them on load. quizRules.questionStatus
    // works their status out from isActive.
    status: {
      type: String,
      enum: QUESTION_STATUSES,
    },
    // "text": players type an answer. "choice": they pick one of `options`.
    // No default, like status: questions saved before types existed are
    // typed-answer ones (see quizRules.questionType).
    type: {
      type: String,
      enum: QUESTION_TYPES,
    },
    // The answer shown to players at the reveal, and to graders all along.
    // For a choice question it is the correct option's text.
    answer: {
      type: String,
    },
    // Other typed answers that count as right. Graders see answers matching
    // these or the answer suggested as correct; players never see them.
    acceptedAnswers: {
      type: [String],
      default: undefined,
    },
    // A choice question's options, in the order players see them.
    options: {
      type: [String],
      default: undefined,
    },
    // Index into options of the right one. Hidden from players until the reveal.
    correctOption: {
      type: Number,
      min: 0,
    },
    // How many players picked each option, counted at the reveal.
    choiceCounts: {
      type: [Number],
      default: undefined,
    },
    // Seconds players get once the question opens; none means no time limit.
    timeLimit: {
      type: Number,
      min: 5,
      max: 600,
    },
    // When answers stop counting, set when a timed question opens.
    closesAt: {
      type: Date,
    },
    // An optional picture shown with the question: a base64 data URL or a
    // link (see Utils/images.js). Not loaded unless asked for, so lists of
    // questions stay small.
    imageUrl: {
      type: String,
      select: false,
    },
    // A new random key with every picture. The picture's address carries it,
    // so only people who were shown the question can load the picture, and
    // each address can be cached for good.
    imageKey: {
      type: String,
    },
    // Read out by screen readers in place of the picture.
    imageAlt: {
      type: String,
    },
    // Shown with the answer at the reveal.
    explanation: {
      type: String,
    },
    // Points for a correct answer; graders start from this.
    points: {
      type: Number,
      min: 0,
    },
    // A draft's place among the drafts. Asked questions are ordered by openedAt.
    order: {
      type: Number,
    },
    openedAt: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
    revealedAt: {
      type: Date,
    },
    // When answers started counting time. Equal to openedAt for questions
    // asked from drafts; kept because timeTaken is measured from it.
    releasedAt: {
      type: Date,
    },
    // True only while the question is open, kept in step with status for
    // older code paths and questions saved before statuses existed.
    isActive: {
      type: Boolean,
      default: false,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

questionSchema.index({ sessionId: 1 });
questionSchema.index({ isActive: 1 });
// At most one open question per session, even if two quiz masters press
// "Open" at the same moment.
questionSchema.index(
  { sessionId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "open" }, name: "one_open_question_per_session" }
);

module.exports = mongoose.model("Question", questionSchema);
