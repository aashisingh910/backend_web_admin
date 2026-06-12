const Staff = require("../user/staff.model");
const Manager = require("../manager/models/manager.model");
const Store = require("../store/store.model");
const Attendance = require("../attendance/attendance.model");
const StaffTarget = require("../targets/staffTarget.model");
const Incentive = require("../incentives/incentive.model");
const CourseProgress = require("../courses/courseProgress.model");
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
  return { employeeCode: user.employeeCode, storeCode: user.storeCode };
};

const monthRange = (month) => {
  const safe = month || new Date().toISOString().slice(0, 7);
  const [year, m] = safe.split("-").map(Number);
  return {
    start: new Date(Date.UTC(year, m - 1, 1)),
    end: new Date(Date.UTC(year, m, 0, 23, 59, 59, 999)),
  };
};

const dateRange = (date) => ({
  start: new Date(`${date}T00:00:00.000Z`),
  end: new Date(`${date}T23:59:59.999Z`),
});

const getProfile = async (user) => {
  const { employeeCode, storeCode } = requireStaff(user);

  const staff = await Staff.findOne({ employeeCode, storeCode, status: "ACTIVE" }).lean();
  if (!staff) {
    const error = new Error("Staff profile not found");
    error.statusCode = 404;
    throw error;
  }

  const [manager, store] = await Promise.all([
    Manager.findOne({ storeCode: staff.storeCode, role: "MANAGER", status: "ACTIVE" }).lean(),
    Store.findOne({ storeCode: staff.storeCode }).lean(),
  ]);

  return {
    staff: {
      id: String(staff._id),
      employeeCode: staff.employeeCode,
      name: staff.name,
      email: staff.email,
      contactNumber: staff.contactNumber,
      role: staff.role,
      designation: staff.designation,
      department: staff.department,
      weeklyOff: staff.weeklyOff,
      status: staff.status,
      coursesCompleted: staff.coursesCompleted || 0,
      badges: staff.badges || [],
      createdAt: staff.createdAt,
      updatedAt: staff.updatedAt,
    },
    manager: manager
      ? {
          id: String(manager._id),
          employeeCode: manager.employeeCode,
          name: manager.name,
          email: manager.email,
          contactNumber: manager.contactNumber,
          role: manager.role,
          designation: manager.designation || "Store Manager",
          department: manager.department || "OPERATIONS",
          storeCode: manager.storeCode,
          storeName: manager.storeName,
        }
      : {
          employeeCode: staff.managerId || "",
          name: staff.managerName || "",
          email: staff.managerEmail || "",
          contactNumber: staff.managerContactNumber || "",
          role: "MANAGER",
          designation: "Store Manager",
          department: "OPERATIONS",
          storeCode: staff.storeCode,
          storeName: staff.storeName,
        },
    store: store
      ? {
          id: String(store._id),
          storeCode: store.storeCode,
          storeName: store.storeName,
          city: store.city,
          state: store.state,
          region: store.region,
          zone: store.zone,
          address: store.address,
          latitude: store.latitude,
          longitude: store.longitude,
          geofenceRadiusMeters: store.geofenceRadiusMeters,
          openingTime: store.openingTime,
          closingTime: store.closingTime,
          status: store.status,
          managerId: store.managerId,
        }
      : {
          storeCode: staff.storeCode,
          storeName: staff.storeName,
          city: staff.city,
          region: staff.region,
        },
  };
};

const getAttendance = async (user, filters = {}) => {
  const { employeeCode, storeCode } = requireStaff(user);

  const query = { employeeCode, storeCode };

  if (filters.date) {
    const { start, end } = dateRange(filters.date);
    query.attendanceDate = { $gte: start, $lte: end };
  } else if (filters.month) {
    const { start, end } = monthRange(filters.month);
    query.attendanceDate = { $gte: start, $lte: end };
  }

  const records = await Attendance.find(query).sort({ attendanceDate: -1 }).lean();

  const present    = records.filter((r) => r.status === "PRESENT").length;
  const late       = records.filter((r) => r.status === "LATE").length;
  const absent     = records.filter((r) => r.status === "ABSENT").length;
  const leave      = records.filter((r) => r.status === "LEAVE").length;
  const weeklyOff  = records.filter((r) => r.status === "WEEKLY_OFF").length;
  const halfDay    = records.filter((r) => r.status === "HALF_DAY").length;

  const scheduledDays = records.filter((r) => r.status !== "WEEKLY_OFF").length;
  const attendedDays  = records.filter((r) => ["PRESENT", "LATE", "HALF_DAY"].includes(r.status)).length;
  const attendancePercent = scheduledDays > 0 ? Math.round((attendedDays / scheduledDays) * 100) : 0;

  return {
    summary: {
      totalRecords: records.length,
      present,
      late,
      absent,
      leave,
      weeklyOff,
      halfDay,
      scheduledDays,
      attendedDays,
      attendancePercent,
    },
    records,
  };
};

const getTargets = async (user, filters = {}) => {
  const { employeeCode, storeCode } = requireStaff(user);

  const query = { employeeCode, storeCode };
  if (filters.month) query.targetMonth = filters.month;
  if (filters.targetType) query.targetType = filters.targetType;

  const records = await StaffTarget.find(query).sort({ targetMonth: -1, createdAt: -1 }).lean();
  const current = records[0] || null;

  return {
    current,
    records,
    summary: {
      totalTargets: records.length,
      currentTarget: current?.assignedTarget || 0,
      actualSales: current?.progress?.actualSales || 0,
      achievementPercent: current?.progress?.achievementPercent || 0,
      remainingTarget: current?.progress?.remainingTarget || 0,
      status: current?.status || "NOT_ASSIGNED",
    },
  };
};

const getIncentives = async (user, filters = {}) => {
  const { employeeCode, storeCode } = requireStaff(user);

  const query = {
    status: "ACTIVE",
    "employee.employeeCode": employeeCode,
    "store.storeCode": storeCode,
  };
  if (filters.month) query.incentiveMonth = filters.month;

  const records = await Incentive.find(query).sort({ incentiveMonth: -1, createdAt: -1 }).lean();

  const totalPayable = records.reduce((sum, r) => sum + Number(r.calculation?.payableIncentive || 0), 0);
  const totalPaid    = records.reduce((sum, r) => sum + Number(r.payout?.paidAmount || 0), 0);

  return {
    summary: {
      totalRecords: records.length,
      totalPayable,
      totalPaid,
      pendingPayout: Math.max(totalPayable - totalPaid, 0),
      pendingManagerReview: records.filter((r) => r.approval?.status === "PENDING_MANAGER_REVIEW").length,
      approvedByManager:    records.filter((r) => r.approval?.status === "APPROVED_BY_MANAGER").length,
      sentToAdmin:          records.filter((r) => r.approval?.status === "SENT_TO_ADMIN").length,
      approvedByAdmin:      records.filter((r) => r.approval?.status === "APPROVED_BY_ADMIN").length,
      rejected: records.filter((r) =>
        ["REJECTED_BY_MANAGER", "REJECTED_BY_ADMIN"].includes(r.approval?.status)
      ).length,
    },
    records,
  };
};

const getCourses = async (user, filters = {}) => {
  const { employeeCode, storeCode } = requireStaff(user);

  const query = { employeeCode, storeCode };
  if (filters.status) query.status = filters.status;

  const records = await CourseProgress.find(query).sort({ createdAt: -1 }).lean();

  return {
    summary: {
      totalAssigned: records.length,
      assigned:      records.filter((r) => r.status === "ASSIGNED").length,
      inProgress:    records.filter((r) => r.status === "IN_PROGRESS").length,
      completed:     records.filter((r) => r.status === "COMPLETED").length,
      failed:        records.filter((r) => r.status === "FAILED").length,
      badgesAwarded: records.filter((r) => r.badgeAwarded).length,
    },
    records,
  };
};

const getNotices = async (user) => {
  const { storeCode } = requireStaff(user);

  return await Notice.find({
    status: "PUBLISHED",
    visibility: "ACTIVE",
    $or: [
      { "target.storeScope": "All Stores" },
      { "target.storeCodes": storeCode },
      { "target.targetAudience": "STAFF" },
      { "target.targetAudience": { $in: ["STAFF"] } },
    ],
  })
    .sort({ noticeDate: -1 })
    .lean();
};

const getDashboard = async (user) => {
  const month = new Date().toISOString().slice(0, 7);

  const [profile, attendance, targets, incentives, courses, notices] = await Promise.all([
    getProfile(user),
    getAttendance(user, { month }),
    getTargets(user, { month }),
    getIncentives(user, { month }),
    getCourses(user),
    getNotices(user),
  ]);

  return {
    profile,
    kpis: {
      attendancePercent:        attendance.summary.attendancePercent,
      presentDays:              attendance.summary.present,
      lateDays:                 attendance.summary.late,
      absentDays:               attendance.summary.absent,
      weeklyOffDays:            attendance.summary.weeklyOff,
      currentTarget:            targets.summary.currentTarget,
      actualSales:              targets.summary.actualSales,
      targetAchievementPercent: targets.summary.achievementPercent,
      remainingTarget:          targets.summary.remainingTarget,
      coursesAssigned:          courses.summary.totalAssigned,
      coursesCompleted:         courses.summary.completed,
      coursesPending:           courses.summary.assigned + courses.summary.inProgress,
      badgesAwarded:            courses.summary.badgesAwarded,
      payableIncentive:         incentives.summary.totalPayable,
      paidIncentive:            incentives.summary.totalPaid,
      pendingIncentive:         incentives.summary.pendingPayout,
      activeNotices:            notices.length,
    },
    attendance,
    targets,
    incentives,
    courses,
    notices,
  };
};

module.exports = {
  getDashboard,
  getProfile,
  getAttendance,
  getTargets,
  getIncentives,
  getCourses,
  getNotices,
};
