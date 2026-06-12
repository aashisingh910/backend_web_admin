const mongoose = require("mongoose");

const assignmentTargetSchema = new mongoose.Schema(
  {
    assignmentMode: {
      type: String,
      enum: [
        "ALL_STAFF",
        "ROLE",
        "STORE",
        "MANAGER_TEAM",
        "DEPARTMENT",
        "SPECIFIC_EMPLOYEES",
      ],
      required: true,
      index: true,
    },

    roles: {
      type: [String],
      default: [],
    },

    storeCodes: {
      type: [String],
      default: [],
    },

    managerIds: {
      type: [String],
      default: [],
    },

    departments: {
      type: [String],
      default: [],
    },

    employeeCodes: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const courseAssignmentSchema = new mongoose.Schema(
  {
    assignmentId: {
      type: String,
      required: true,
      unique: true,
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

    target: {
      type: assignmentTargetSchema,
      required: true,
    },

    assignedBy: {
      type: String,
      default: "ADMIN",
    },

    assignedByName: {
      type: String,
      default: "Admin",
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    dueDate: {
      type: Date,
      default: null,
    },

    mandatory: {
      type: Boolean,
      default: true,
    },

    remarks: {
      type: String,
      default: "",
    },

    assignedStaffCount: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "CANCELLED"],
      default: "ACTIVE",
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "course_assignments",
  }
);

module.exports = mongoose.model("CourseAssignment", courseAssignmentSchema);
