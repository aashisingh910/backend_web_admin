const courseService = require("./course.service");

exports.getAllCourses = async (req, res) => {
  try {
    const data = await courseService.getAllCourses(req.query);

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch courses",
    });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const data = await courseService.getCourseById(req.params.courseId);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch course",
    });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const data = await courseService.createCourse(req.body, req.user);

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate courseId",
        duplicateValue: error.keyValue,
      });
    }

    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to create course",
    });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const data = await courseService.updateCourse(
      req.params.courseId,
      req.body,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Course updated successfully",
      data,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update course",
    });
  }
};

exports.assignCourse = async (req, res) => {
  try {
    const data = await courseService.assignCourse(req.body, req.user);

    res.status(201).json({
      success: true,
      message: "Course assigned successfully",
      data,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Course assignment progress already exists for some staff",
      });
    }

    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to assign course",
    });
  }
};
