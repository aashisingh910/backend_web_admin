const mongoose = require("mongoose");

const assignedStoreSchema = new mongoose.Schema(
  {
    storeCode: String,
    storeName: String,
    city: String,
    region: String,
  },
  { _id: false }
);

const staffSchema = new mongoose.Schema(
  {
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    contactNumber: {
      type: String,
      trim: true,
      index: true,
    },
    role: {
      type: String,
      default: "STAFF",
      enum: ["STAFF"],
      index: true,
    },
    designation: String,
    department: String,

    storeCode: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    storeName: String,
    city: String,
    region: String,

    status: {
      type: String,
      default: "ACTIVE",
      enum: ["ACTIVE", "INACTIVE"],
      index: true,
    },

    managerId: {
      type: String,
      index: true,
      trim: true,
    },
    managerName: String,
    managerEmail: String,
    managerContactNumber: String,

    assignedStore: assignedStoreSchema,

    weeklyOff: {
      type: String,
      default: "",
      enum: ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },

    monthlyTarget: {
      type: Number,
      default: 0,
    },
    coursesCompleted: {
      type: Number,
      default: 0,
    },
    badges: {
      type: [
        {
          badgeId: String,
          badgeName: String,
          badgeIcon: String,
          badgeColor: String,
          description: String,
          courseId: String,
          courseTitle: String,
          awardedAt: Date,
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: "staff",
  }
);

module.exports = mongoose.model("Staff", staffSchema);
