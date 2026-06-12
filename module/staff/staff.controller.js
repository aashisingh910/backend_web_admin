const staffService = require("./staff.service");

const send = (res, data) =>
  res.status(200).json({ success: true, data });

const fail = (res, error, fallback) =>
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || fallback,
  });

exports.getMyProfile = async (req, res) => {
  try { send(res, await staffService.getMyProfile(req.user)); }
  catch (e) { fail(res, e, "Failed to load staff profile"); }
};

exports.getMyAttendance = async (req, res) => {
  try { send(res, await staffService.getMyAttendance(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load attendance"); }
};

exports.getMyTargets = async (req, res) => {
  try { send(res, await staffService.getMyTargets(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load targets"); }
};

exports.getMyIncentives = async (req, res) => {
  try { send(res, await staffService.getMyIncentives(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load incentives"); }
};

exports.getMyCourses = async (req, res) => {
  try { send(res, await staffService.getMyCourses(req.user)); }
  catch (e) { fail(res, e, "Failed to load courses"); }
};

exports.getMyNotices = async (req, res) => {
  try { send(res, await staffService.getMyNotices(req.user)); }
  catch (e) { fail(res, e, "Failed to load notices"); }
};
