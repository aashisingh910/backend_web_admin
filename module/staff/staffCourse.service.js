const Course = require("../courses/course.model");
const CourseProgress = require("../courses/courseProgress.model");
const Staff = require("../user/staff.model");

const requireStaff = (user) => {
  const role = String(user?.role || "").toUpperCase();

  if (role !== "STAFF") {
    const error = new Error("Staff access required");
    error.statusCode = 403;
    throw error;
  }

  if (!user.employeeCode || !user.storeCode) {
    const error = new Error("Staff employeeCode/storeCode missing in token");
    error.statusCode = 400;
    throw error;
  }

  return user.employeeCode;
};

const getMyAssignedCourses = async (user, filters = {}) => {
  requireStaff(user);

  const query = {
    employeeCode: user.employeeCode,
    storeCode: user.storeCode,
  };

  if (filters.status) {
    query.status = filters.status;
  }

  return await CourseProgress.find(query)
    .sort({ createdAt: -1 })
    .lean();
};

const startCourse = async (user, progressId) => {
  requireStaff(user);

  const progress = await CourseProgress.findOne({
    progressId,
    employeeCode: user.employeeCode,
    storeCode: user.storeCode,
  });

  if (!progress) {
    const error = new Error("Course assignment not found");
    error.statusCode = 404;
    throw error;
  }

  if (progress.status === "ASSIGNED") {
    progress.status = "IN_PROGRESS";
    progress.startedAt = new Date();
    await progress.save();
  }

  return progress;
};

const submitCourse = async (user, progressId, submittedAnswers = []) => {
  requireStaff(user);

  const progress = await CourseProgress.findOne({
    progressId,
    employeeCode: user.employeeCode,
    storeCode: user.storeCode,
  });

  if (!progress) {
    const error = new Error("Course assignment not found");
    error.statusCode = 404;
    throw error;
  }

  const course = await Course.findOne({
    courseId: progress.courseId,
  }).lean();

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  let totalMarks = 0;
  let obtainedMarks = 0;

  const evaluatedAnswers = course.questions.map((question) => {
    const submitted = submittedAnswers.find(
      (answer) => answer.questionId === question.questionId
    );

    const maxMarks = Number(question.marks || 1);
    totalMarks += maxMarks;

    let isCorrect = false;

    if (question.type === "MCQ" || question.type === "TRUE_FALSE") {
      isCorrect =
        String(submitted?.answer || "").trim().toLowerCase() ===
        String(question.correctAnswer || "").trim().toLowerCase();
    }

    if (question.type === "DESCRIPTIVE") {
      isCorrect = false;
    }

    const marksAwarded = isCorrect ? maxMarks : 0;
    obtainedMarks += marksAwarded;

    return {
      questionId: question.questionId,
      type: question.type,
      submittedAnswer: submitted?.answer ?? "",
      correctAnswer:
        question.type === "DESCRIPTIVE" ? null : question.correctAnswer,
      isCorrect,
      marksAwarded,
      maxMarks,
    };
  });

  const scorePercent =
    totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;

  const passed = scorePercent >= Number(course.passingScorePercent || 70);

  progress.answers = evaluatedAnswers;
  progress.score = {
    totalMarks,
    obtainedMarks,
    scorePercent,
    passingScorePercent: course.passingScorePercent || 70,
    passed,
  };

  progress.completedAt = new Date();
  progress.status = passed ? "COMPLETED" : "FAILED";

  if (passed && !progress.badgeAwarded) {
    const badge = course.completionBadge || {
      badgeId: `BADGE-${course.courseId}`,
      badgeName: `${course.title} Completed`,
      badgeIcon: "🏅",
      badgeColor: "gold",
      description: `Awarded for completing ${course.title}`,
    };

    progress.badgeAwarded = true;
    progress.awardedBadge = {
      ...badge,
      awardedAt: new Date(),
    };

    await Staff.updateOne(
      {
        employeeCode: user.employeeCode,
        storeCode: user.storeCode,
      },
      {
        $inc: {
          coursesCompleted: 1,
        },
        $addToSet: {
          badges: {
            badgeId: badge.badgeId,
            badgeName: badge.badgeName,
            badgeIcon: badge.badgeIcon,
            badgeColor: badge.badgeColor,
            description: badge.description,
            courseId: course.courseId,
            courseTitle: course.title,
            awardedAt: new Date(),
          },
        },
      }
    );
  }

  await progress.save();

  return progress;
};

module.exports = {
  getMyAssignedCourses,
  startCourse,
  submitCourse,
};
