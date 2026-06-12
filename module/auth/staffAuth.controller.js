const staffAuthService = require("./staffAuth.service");

exports.loginStaffWithoutPassword = async (req, res) => {
  try {
    const result = await staffAuthService.loginStaffWithoutPassword({
      identifier: req.body.identifier,
    });
    res.status(200).json({
      success: true,
      message: "Staff login successful",
      data: result,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Staff login failed",
    });
  }
};
