const Staff = require("../user/staff.model");
const Attendance = require("../attendance/attendance.model");
const StaffTarget = require("../targets/staffTarget.model");
const Incentive = require("../incentives/incentive.model");
const Course = require("../courses/course.model");
const Notice = require("../notices/notice.model");

const requireStaff = (user) => {
  const role = String(user?.role || "").toUpperCase();
  if (role !== "STAFF") {
    const error = new Error("Staff access required");
    error.statusCode = 403;
    throw error;
  }
  if (!user.employeeCode) {
    const error = new Error("Staff employeeCode missing in token");
    error.statusCode = 400;
    throw error;
  }
  if (!user.storeCode) {
    const error = new Error("Staff storeCode missing in token");
    error.statusCode = 400;
    throw error;
  }
  return user.employeeCode;
};

const dateRange = (date) => ({
  start: new Date(`${date}T00:00:00.000Z`),
  end: new Date(`${date}T23:59:59.999Z`),
});

const monthRange = (month) => {
  const [year, m] = month.split("-").map(Number);
  return {
    start: new Date(Date.UTC(year, m - 1, 1)),
    end: new Date(Date.UTC(year, m, 0, 23, 59, 59, 999)),
  };
};

const getMyProfile = async (user) => {
  const employeeCode = requireStaff(user);
  if (!user.storeCode) {
    const error = new Error("Staff storeCode missing in token");
    error.statusCode = 400;
    throw error;
  }

  const staff = await Staff.findOne({
    employeeCode,
    storeCode: user.storeCode,
    status: "ACTIVE",
  }).lean();
  if (!staff) {
    const error = new Error("Staff profile not found");
    error.statusCode = 404;
    throw error;
  }
  return staff;
};

const getMyAttendance = async (user, filters = {}) => {
  const employeeCode = requireStaff(user);

  const query = { employeeCode, storeCode: user.storeCode };

  if (filters.date) {
    const { start, end } = dateRange(filters.date);
    query.attendanceDate = { $gte: start, $lte: end };
  } else if (filters.month) {
    const { start, end } = monthRange(filters.month);
    query.attendanceDate = { $gte: start, $lte: end };
  }

  return await Attendance.find(query).sort({ attendanceDate: -1 }).lean();
};

const getMyTargets = async (user, filters = {}) => {
  const employeeCode = requireStaff(user);

  const query = { employeeCode, storeCode: user.storeCode };
  if (filters.month) query.targetMonth = filters.month;
  if (filters.targetType) query.targetType = filters.targetType;

  return await StaffTarget.find(query).sort({ targetMonth: -1 }).lean();
};

const getMyIncentives = async (user, filters = {}) => {
  const employeeCode = requireStaff(user);

  const query = {
    status: "ACTIVE",
    "employee.employeeCode": employeeCode,
    "store.storeCode": user.storeCode,
  };
  if (filters.month) query.incentiveMonth = filters.month;
  else if (filters.incentiveMonth) query.incentiveMonth = filters.incentiveMonth;

  return await Incentive.find(query).sort({ incentiveMonth: -1 }).lean();
};

const getMyCourses = async (user) => {
  requireStaff(user);
  return await Course.find({
    status: "ACTIVE",
    $or: [
      { audienceRoles: { $in: ["STAFF", "MANAGER"] } },
      { audienceRoles: { $exists: false } },
    ],
  })
    .select("-questions.correctAnswer")
    .sort({ createdAt: -1 })
    .lean();
};

const getMyNotices = async (user) => {
  requireStaff(user);
  return await Notice.find({
    status: "PUBLISHED",
    visibility: "ACTIVE",
    $or: [
      { "target.storeScope": "All Stores" },
      { "target.storeCodes": user.storeCode },
      { "target.targetAudience": "STAFF" },
      { "target.targetAudience": { $in: ["STAFF"] } },
    ],
  })
    .sort({ noticeDate: -1 })
    .lean();
};

module.exports = {
  getMyProfile,
  getMyAttendance,
  getMyTargets,
  getMyIncentives,
  getMyCourses,
  getMyNotices,
};
