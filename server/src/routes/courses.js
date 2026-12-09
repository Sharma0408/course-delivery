const express = require("express");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const { requireAuth, requireRole } = require("../middleware/auth");
const { canMove } = require("../utils/courseStates");

const ActivityLog = require("../models/ActivityLog");
const { logActivity } = require("../utils/activity");

const router = express.Router();
router.use(requireAuth); 
// every course route needs a logged-in user-------

// returns the course, or sends a 404 and returns null-------------------------------------------
async function findCourse(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: "Course not found" });
    return null;
  }
  const course = await Course.findById(req.params.id);
  if (!course) {
    res.status(404).json({ message: "Course not found" });
    return null;
  }
  return course;
}

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

// create ----> always starts as a draft
router.post("/", requireRole("instructor"), async (req, res) => {
  const { title, description, category } = req.body || {};
  if (!clean(title) || !clean(description) || !clean(category)) {
    return res.status(400).json({ message: "Title, description and category are required" });
  }
  const course = await Course.create({
    title,
    description,
    category,
    instructor: req.user._id,
  });
    await logActivity(course._id, req.user._id, "created", { title: course.title });
  res.status(201).json({ course });
});

// Edit feature
router.put("/:id", requireRole("instructor"), async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;

  const changes = {};
  for (const field of ["title", "description", "category"]) {
    if (req.body && req.body[field] !== undefined) {
      const newValue = clean(req.body[field]);
      if (!newValue) {
        return res.status(400).json({ message: `${field} cannot be empty` });
      }
      if (newValue !== course[field]) {
        changes[field] = { from: course[field], to: newValue };
        course[field] = newValue;
      }
    }
  }

  if (Object.keys(changes).length === 0) return res.json({ course }); // nothing changed, nothing logged
  await course.save();
  await logActivity(course._id, req.user._id, "edited", changes);
  res.json({ course });
});

//Learners can only see published courses.
router.get("/:id", async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (req.user.role === "learner" && course.status !== "published") {
    return res.status(404).json({ message: "Course not found" });
  }
  await course.populate("instructor", "name");
  res.json({ course });
});

async function changeStatus(req, res, target, logType) {
  const course = await findCourse(req, res);
  if (!course) return;
  if (!canMove(course.status, target)) {
    return res
      .status(409)
      .json({ message: `A ${course.status} course cannot be moved to ${target}` });
  }
  const from = course.status;
  course.status = target;
  await course.save();
  await logActivity(course._id, req.user._id, logType, { from, to: target });
  res.json({ course });
}

router.post("/:id/archive", requireRole("instructor"), (req, res) =>
  changeStatus(req, res, "archived", "archived")
);
router.post("/:id/restore", requireRole("instructor"), (req, res) =>
  changeStatus(req, res, "published", "restored")
);

// Add a comment (instructors on any course, learners on published ones)
router.post("/:id/comments", async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (req.user.role === "learner" && course.status !== "published") {
    return res.status(404).json({ message: "Course not found" });
  }

  const text = clean((req.body || {}).text);
  if (!text) return res.status(400).json({ message: "Comment cannot be empty" });
  if (text.length > 1000) {
    return res.status(400).json({ message: "Comment must be 1000 characters or fewer" });
  }

  const entry = await logActivity(course._id, req.user._id, "comment", { text });
  res.status(201).json({ entry });
});

// Read the log. Instructors see everything; learners see only comments.
router.get("/:id/activity", async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (req.user.role === "learner" && course.status !== "published") {
    return res.status(404).json({ message: "Course not found" });
  }

  const filter = { course: course._id };
  if (req.user.role === "learner") filter.type = "comment";

  const entries = await ActivityLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .populate("actor", "name role");
  res.json({ entries });
});

module.exports = router;

//Edit only copies three fields. If we copied the whole request body, someone could send "status":"published" or "enrollmentCount":999 and skip the rules.
//