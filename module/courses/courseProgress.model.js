const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    questionId: String,
    type: String,
    submittedAnswer: mongoose.Schema.Types.Mixed,
    correctAnswer: mongoose.Schema.Types.Mixed,
    isCorrect: Boolean,
    marksAwarded: {
      type: Number,
      default: 0,
    },
    maxMarks: {
      type: Number,
      default: 1,
    },
  },
  { _id: false }
);

const awardedBadgeSchema = new mongoose.Schema(
  {
    badgeId: String,
    badgeName: String,
    badgeIcon: String,
    badgeColor: String,
    description: String,
    awardedAt: Date,
  },
  { _id: false }
);

const courseProgressSchema = new mongoose.Schema(
  {
    progressId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    assignmentId: {
      type: String,
      required: true,
      index: true,
    },

    courseId: {
      type: String,
      required: true,
      index: true,
    },

    courseTitle: {
      type: String,
      required: true,
    },

    employeeCode: {
      type: String,
      required: true,
      index: true,
    },

    employeeName: String,

    role: {
      type: String,
      default: "STAFF",
    },

    department: String,
    designation: String,

    storeCode: {
      type: String,
      required: true,
      index: true,
    },

    storeName: String,
    city: String,
    region: String,

    managerId: String,
    managerName: String,
    managerEmail: String,

    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    answers: {
      type: [answerSchema],
      default: [],
    },

    score: {
      totalMarks: {
        type: Number,
        default: 0,
      },
      obtainedMarks: {
        type: Number,
        default: 0,
      },
      scorePercent: {
        type: Number,
        default: 0,
      },
      passingScorePercent: {
        type: Number,
        default: 70,
      },
      passed: {
        type: Boolean,
        default: false,
      },
    },

    badgeAwarded: {
      type: Boolean,
      default: false,
    },

    awardedBadge: awardedBadgeSchema,

    status: {
      type: String,
      enum: ["ASSIGNED", "IN_PROGRESS", "COMPLETED", "FAILED"],
      default: "ASSIGNED",
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "course_progress",
  }
);

module.exports = mongoose.model("CourseProgress", courseProgressSchema);
