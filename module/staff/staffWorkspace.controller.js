const service = require("./staffWorkspace.service");

const send = (res, data) => res.status(200).json({ success: true, data });

const fail = (res, error, fallback) =>
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || fallback,
  });

exports.getDashboard = async (req, res) => {
  try { send(res, await service.getDashboard(req.user)); }
  catch (e) { fail(res, e, "Failed to load staff dashboard"); }
};

exports.getProfile = async (req, res) => {
  try { send(res, await service.getProfile(req.user)); }
  catch (e) { fail(res, e, "Failed to load staff profile"); }
};

exports.getAttendance = async (req, res) => {
  try { send(res, await service.getAttendance(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load staff attendance"); }
};

exports.getTargets = async (req, res) => {
  try { send(res, await service.getTargets(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load staff targets"); }
};

exports.getIncentives = async (req, res) => {
  try { send(res, await service.getIncentives(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load staff incentives"); }
};

exports.getCourses = async (req, res) => {
  try { send(res, await service.getCourses(req.user, req.query)); }
  catch (e) { fail(res, e, "Failed to load staff courses"); }
};

exports.getNotices = async (req, res) => {
  try { send(res, await service.getNotices(req.user)); }
  catch (e) { fail(res, e, "Failed to load staff notices"); }
};
