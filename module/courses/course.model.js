const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      enum: ["MCQ", "TRUE_FALSE", "DESCRIPTIVE"],
      required: true,
    },

    question: {
      type: String,
      required: true,
    },

    options: {
      type: [String],
      default: [],
    },

    correctAnswer: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    marks: {
      type: Number,
      default: 1,
    },
  },
  { _id: false }
);

const badgeSchema = new mongoose.Schema(
  {
    badgeId: String,
    badgeName: String,
    badgeIcon: String,
    badgeColor: String,
    description: String,
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    courseId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      default: "GENERAL",
      index: true,
    },

    level: {
      type: String,
      enum: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
      default: "BEGINNER",
    },

    description: {
      type: String,
      default: "",
    },

    readingContent: {
      type: String,
      required: true,
    },

    estimatedMinutes: {
      type: Number,
      default: 15,
    },

    passingScorePercent: {
      type: Number,
      default: 70,
    },

    questions: {
      type: [questionSchema],
      default: [],
    },

    completionBadge: badgeSchema,

    createdBy: {
      type: String,
      default: "ADMIN",
    },

    updatedBy: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "courses",
  }
);

module.exports = mongoose.model("Course", courseSchema);
