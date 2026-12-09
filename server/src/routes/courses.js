const express = require("express");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const { requireAuth, requireRole } = require("../middleware/auth");
const { canMove } = require("../utils/courseStates");

const ActivityLog = require("../models/ActivityLog");
const { logActivity } = require("../utils/activity");
const Lesson = require("../models/Lesson");
const router = express.Router();
const Enrollment = require("../models/Enrollment");
const User = require("../models/User");
router.use(requireAuth); 

// every course route needs a logged-in user-------------------

// returns the course, or sends a 404 and returns null---------------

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


function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SORT_FIELDS = ["title", "createdAt", "enrollmentCount"];
const STATUSES = ["draft", "published", "archived"];
const COLLATION = { locale: "en", strength: 2 }; 
// case-insensitive comparing and sorting

// Options for the filter dropdowns
router.get("/filters", async (req, res) => {
  const base = req.user.role === "learner" ? { status: "published" } : {};
  const categories = await Course.distinct("category", base);
  const instructorIds = await Course.distinct("instructor", base);
  const instructors = await User.find({ _id: { $in: instructorIds } }).select("name");
  categories.sort((a, b) => a.localeCompare(b));
  res.json({ categories, instructors });
});

// The course list
router.get("/", async (req, res) => {
  const isLearner = req.user.role === "learner";
  const filter = {};

  // Visibility: learners see published only. Instructors see all and may filter by status.
  if (isLearner) {
    filter.status = "published";
  } else if (clean(req.query.status)) {
    const status = clean(req.query.status);
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "status must be draft, published or archived" });
    }
    filter.status = status;
  }

  // Text search over title and description
  const q = clean(req.query.q);
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  const category = clean(req.query.category);
  if (category) filter.category = category;

  const instructor = clean(req.query.instructor);
  if (instructor) {
    if (!mongoose.isValidObjectId(instructor)) {
      return res.status(400).json({ message: "instructor must be a valid id" });
    }
    filter.instructor = instructor;
  }

  // Sorting: only whitelisted fields. Falls back to newest first.
  const sortBy = SORT_FIELDS.includes(req.query.sort) ? req.query.sort : "createdAt";
  const order =
    req.query.order === "asc" ? 1 : req.query.order === "desc" ? -1 : sortBy === "title" ? 1 : -1;

  // Pagination: page starts at 1, limit is capped at 50
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  const [total, courses] = await Promise.all([
    Course.countDocuments(filter).collation(COLLATION),
    Course.find(filter)
      .collation(COLLATION)
      .sort({ [sortBy]: order, _id: 1 }) // _id breaks ties so pages never repeat or skip rows
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("instructor", "name")
      .lean(),
  ]);

  // Tell learners which of these courses they are already enrolled in
  if (isLearner && courses.length > 0) {
    const mine = await Enrollment.find({
      learner: req.user._id,
      course: { $in: courses.map((c) => c._id) },
    }).select("course");
    const enrolledIds = new Set(mine.map((e) => String(e.course)));
    for (const c of courses) c.enrolled = enrolledIds.has(String(c._id));
  }

  res.json({ courses, page, limit, total, totalPages: Math.ceil(total / limit) });
});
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

  if (Object.keys(changes).length === 0) return res.json({ course }); 
  // nothing changed, nothing logged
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

// Publish only drafts, and only if there is at least one lesson
router.post("/:id/publish", requireRole("instructor"), async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;

  if (course.status !== "draft") {
    const hint = course.status === "archived" ? " Use restore instead." : "";
    return res
      .status(409)
      .json({ message: `Only a draft course can be published. This course is ${course.status}.${hint}` });
  }

  const lessonCount = await Lesson.countDocuments({ course: course._id });
  if (lessonCount === 0) {
    return res
      .status(409)
      .json({ message: "A course needs at least one lesson before it can be published" });
  }

  course.status = "published";
  await course.save();
  await logActivity(course._id, req.user._id, "published", { from: "draft", to: "published" });
  res.json({ course });
});

//archive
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
