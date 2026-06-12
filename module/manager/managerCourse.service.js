const CourseProgress = require("../courses/courseProgress.model");

const requireManager = (user) => {
  const role = String(user?.role || "").toUpperCase();

  if (role !== "MANAGER") {
    const error = new Error("Manager access required");
    error.statusCode = 403;
    throw error;
  }

  if (!user.storeCode) {
    const error = new Error("Manager storeCode missing in token");
    error.statusCode = 400;
    throw error;
  }

  return user.storeCode;
};

const getManagerStoreCourses = async (user, filters = {}) => {
  const storeCode = requireManager(user);

  const query = {
    storeCode,
  };

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.employeeCode) {
    query.employeeCode = filters.employeeCode;
  }

  if (filters.courseId) {
    query.courseId = filters.courseId;
  }

  const records = await CourseProgress.find(query)
    .sort({ createdAt: -1 })
    .lean();

  const summary = {
    totalAssigned: records.length,
    completed: records.filter((r) => r.status === "COMPLETED").length,
    inProgress: records.filter((r) => r.status === "IN_PROGRESS").length,
    failed: records.filter((r) => r.status === "FAILED").length,
    assigned: records.filter((r) => r.status === "ASSIGNED").length,
    badgesAwarded: records.filter((r) => r.badgeAwarded).length,
  };

  return {
    storeCode,
    storeName: user.storeName,
    managerId: user.employeeCode,
    managerName: user.name,
    summary,
    records,
  };
};

module.exports = {
  getManagerStoreCourses,
};
