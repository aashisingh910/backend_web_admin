const router = require("express").Router();
const auth = require("../../middleware/auth");
const requireRole = require("../../middleware/role");
const staffController = require("./staff.controller");
const staffCourseController = require("./staffCourse.controller");

router.use(auth);
router.use(requireRole("STAFF"));

router.get("/me", staffController.getMyProfile);
router.get("/attendance", staffController.getMyAttendance);
router.get("/targets", staffController.getMyTargets);
router.get("/incentives", staffController.getMyIncentives);
router.get("/notices", staffController.getMyNotices);

router.get("/courses", staffCourseController.getMyAssignedCourses);
router.patch("/courses/:progressId/start", staffCourseController.startCourse);
router.post("/courses/:progressId/submit", staffCourseController.submitCourse);

module.exports = router;
