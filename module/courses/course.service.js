const Course = require("./course.model");
const CourseAssignment = require("./courseAssignment.model");
const CourseProgress = require("./courseProgress.model");
const Staff = require("../user/staff.model");

const generateId = (prefix) => {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
};

const calculateTotalMarks = (questions = []) => {
  return questions.reduce((sum, q) => sum + Number(q.marks || 1), 0);
};

const createCourse = async (payload, user) => {
  if (!payload.title || !payload.readingContent) {
    const error = new Error("title and readingContent are required");
    error.statusCode = 400;
    throw error;
  }

  const courseId = payload.courseId || generateId("COURSE");

  const existing = await Course.findOne({ courseId });

  if (existing) {
    const error = new Error("Course already exists with this courseId");
    error.statusCode = 409;
    throw error;
  }

  const course = await Course.create({
    courseId,
    title: payload.title,
    category: payload.category || "GENERAL",
    level: payload.level || "BEGINNER",
    description: payload.description || "",
    readingContent: payload.readingContent,
    estimatedMinutes: payload.estimatedMinutes || 15,
    passingScorePercent: payload.passingScorePercent || 70,
    questions: payload.questions || [],
    completionBadge: payload.completionBadge || {
      badgeId: `BADGE-${courseId}`,
      badgeName: `${payload.title} Completed`,
      badgeIcon: "🏅",
      badgeColor: "gold",
      description: `Awarded for completing ${payload.title}`,
    },
    createdBy: user?.employeeCode || user?.email || "ADMIN",
    status: payload.status || "ACTIVE",
  });

  return course;
};

const updateCourse = async (courseId, updates, user) => {
  const course = await Course.findOne({ courseId });

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const allowedFields = [
    "title",
    "category",
    "level",
    "description",
    "readingContent",
    "estimatedMinutes",
    "passingScorePercent",
    "questions",
    "completionBadge",
    "status",
  ];

  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      course[field] = updates[field];
    }
  });

  course.updatedBy = user?.employeeCode || user?.email || "ADMIN";

  await course.save();

  return course;
};

const getAllCourses = async (filters = {}) => {
  const query = {};

  if (filters.status) query.status = filters.status;
  if (filters.category) query.category = new RegExp(filters.category, "i");
  if (filters.level) query.level = filters.level;

  return await Course.find(query)
    .sort({ createdAt: -1 })
    .lean();
};

const getCourseById = async (courseId) => {
  const course = await Course.findOne({ courseId }).lean();

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  return course;
};

const resolveAssignedStaff = async (target) => {
  const query = {
    role: "STAFF",
    status: "ACTIVE",
  };

  if (!target || !target.assignmentMode) {
    const error = new Error("target.assignmentMode is required");
    error.statusCode = 400;
    throw error;
  }

  if (target.assignmentMode === "ALL_STAFF") {
    return await Staff.find(query).lean();
  }

  if (target.assignmentMode === "ROLE") {
    query.role = {
      $in: target.roles && target.roles.length ? target.roles : ["STAFF"],
    };
  }

  if (target.assignmentMode === "STORE") {
    if (!target.storeCodes || !target.storeCodes.length) {
      const error = new Error("storeCodes are required for STORE assignment");
      error.statusCode = 400;
      throw error;
    }

    query.storeCode = {
      $in: target.storeCodes,
    };
  }

  if (target.assignmentMode === "MANAGER_TEAM") {
    if (!target.managerIds || !target.managerIds.length) {
      const error = new Error("managerIds are required for MANAGER_TEAM assignment");
      error.statusCode = 400;
      throw error;
    }

    query.managerId = {
      $in: target.managerIds,
    };
  }

  if (target.assignmentMode === "DEPARTMENT") {
    if (!target.departments || !target.departments.length) {
      const error = new Error("departments are required for DEPARTMENT assignment");
      error.statusCode = 400;
      throw error;
    }

    query.department = {
      $in: target.departments,
    };
  }

  if (target.assignmentMode === "SPECIFIC_EMPLOYEES") {
    if (!target.employeeCodes || !target.employeeCodes.length) {
      const error = new Error(
        "employeeCodes are required for SPECIFIC_EMPLOYEES assignment"
      );
      error.statusCode = 400;
      throw error;
    }

    query.employeeCode = {
      $in: target.employeeCodes,
    };
  }

  return await Staff.find(query).lean();
};

const assignCourse = async (payload, user) => {
  if (!payload.courseId || !payload.target) {
    const error = new Error("courseId and target are required");
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findOne({
    courseId: payload.courseId,
    status: "ACTIVE",
  }).lean();

  if (!course) {
    const error = new Error("Active course not found");
    error.statusCode = 404;
    throw error;
  }

  const staffList = await resolveAssignedStaff(payload.target);

  if (!staffList.length) {
    const error = new Error("No staff found for selected assignment target");
    error.statusCode = 404;
    throw error;
  }

  const assignmentId =
    payload.assignmentId || generateId(`ASSIGN-${course.courseId}`);

  const assignment = await CourseAssignment.create({
    assignmentId,
    courseId: course.courseId,
    courseTitle: course.title,
    target: payload.target,
    assignedBy: user?.employeeCode || user?.email || "ADMIN",
    assignedByName: user?.name || "Admin",
    dueDate: payload.dueDate || null,
    mandatory: payload.mandatory ?? true,
    remarks: payload.remarks || "",
    assignedStaffCount: staffList.length,
    status: "ACTIVE",
  });

  const totalMarks = calculateTotalMarks(course.questions);

  const progressDocs = staffList.map((staff) => ({
    progressId: `PROGRESS-${assignmentId}-${staff.employeeCode}`,
    assignmentId,
    courseId: course.courseId,
    courseTitle: course.title,

    employeeCode: staff.employeeCode,
    employeeName: staff.name,
    role: staff.role,
    department: staff.department,
    designation: staff.designation,

    storeCode: staff.storeCode,
    storeName: staff.storeName,
    city: staff.city,
    region: staff.region,

    managerId: staff.managerId,
    managerName: staff.managerName,
    managerEmail: staff.managerEmail,

    score: {
      totalMarks,
      obtainedMarks: 0,
      scorePercent: 0,
      passingScorePercent: course.passingScorePercent || 70,
      passed: false,
    },

    status: "ASSIGNED",
  }));

  if (progressDocs.length) {
    await CourseProgress.insertMany(progressDocs, {
      ordered: false,
    }).catch(() => null);
  }

  return {
    assignment,
    assignedStaffCount: staffList.length,
  };
};

module.exports = {
  createCourse,
  updateCourse,
  getAllCourses,
  getCourseById,
  assignCourse,
};
