const staffCourseService = require("./staffCourse.service");

exports.getMyAssignedCourses = async (req, res) => {
  try {
    const data = await staffCourseService.getMyAssignedCourses(
      req.user,
      req.query
    );

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch staff courses",
    });
  }
};

exports.startCourse = async (req, res) => {
  try {
    const data = await staffCourseService.startCourse(
      req.user,
      req.params.progressId
    );

    res.status(200).json({
      success: true,
      message: "Course started",
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to start course",
    });
  }
};

exports.submitCourse = async (req, res) => {
  try {
    const data = await staffCourseService.submitCourse(
      req.user,
      req.params.progressId,
      req.body.answers || []
    );

    res.status(200).json({
      success: true,
      message: "Course submitted successfully",
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to submit course",
    });
  }
};
