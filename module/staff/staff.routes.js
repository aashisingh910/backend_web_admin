const router = require("express").Router();
const auth = require("../../middleware/auth");
const requireRole = require("../../middleware/role");
const staffWorkspaceController = require("./staffWorkspace.controller");
const staffCourseController = require("./staffCourse.controller");

router.use(auth);
router.use(requireRole("STAFF"));

// Dashboard — all KPIs in one call
router.get("/dashboard", staffWorkspaceController.getDashboard);

// Profile — staff + manager + store details
router.get("/profile",    staffWorkspaceController.getProfile);

// Individual data views
router.get("/attendance", staffWorkspaceController.getAttendance);
router.get("/targets",    staffWorkspaceController.getTargets);
router.get("/incentives", staffWorkspaceController.getIncentives);
router.get("/notices",    staffWorkspaceController.getNotices);

// Courses — summary + records list
router.get("/courses", staffWorkspaceController.getCourses);

// Course actions
router.patch("/courses/:progressId/start",  staffCourseController.startCourse);
router.post("/courses/:progressId/submit",  staffCourseController.submitCourse);

module.exports = router;
