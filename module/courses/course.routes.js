const router = require("express").Router();
const auth = require("../../middleware/auth");
const requireRole = require("../../middleware/role");
const courseController = require("./course.controller");

router.get("/", auth, courseController.getAllCourses);

router.get("/:courseId", auth, courseController.getCourseById);

router.post(
  "/",
  auth,
  requireRole("ADMIN"),
  courseController.createCourse
);

router.put(
  "/:courseId",
  auth,
  requireRole("ADMIN"),
  courseController.updateCourse
);

router.post(
  "/assign",
  auth,
  requireRole("ADMIN"),
  courseController.assignCourse
);

module.exports = router;
