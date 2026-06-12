const managerCourseService = require("./managerCourse.service");

exports.getManagerStoreCourses = async (req, res) => {
  try {
    const data = await managerCourseService.getManagerStoreCourses(
      req.user,
      req.query
    );

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch manager courses",
    });
  }
};
