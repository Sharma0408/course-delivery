const express = require("express");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const { requireAuth, requireRole } = require("../middleware/auth");
const { logActivity } = require("../utils/activity");

const router = express.Router({ mergeParams: true }); 
// gives us courseId from the parent path
router.use(requireAuth);

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

async function findCourse(req, res) {
  const { courseId } = req.params;
  const course = mongoose.isValidObjectId(courseId) ? await Course.findById(courseId) : null;
  if (!course) {
    res.status(404).json({ message: "Course not found" });
    return null;
  }
  return course;
}

async function findLesson(req, res, course) {
  const { lessonId } = req.params;
  const lesson = mongoose.isValidObjectId(lessonId)
    ? await Lesson.findOne({ _id: lessonId, course: course._id })
    : null;
  if (!lesson) {
    res.status(404).json({ message: "Lesson not found" });
    return null;
  }
  return lesson;
}

// Archived courses are frozen until restored
function isArchived(course, res) {
  if (course.status === "archived") {
    res.status(409).json({ message: "Restore this course before changing its lessons" });
    return true;
  }
  return false;
}

// List lessons in order. Learners can only see lessons of published courses.
router.get("/", async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (req.user.role === "learner" && course.status !== "published") {
    return res.status(404).json({ message: "Course not found" });
  }
  const lessons = await Lesson.find({ course: course._id }).sort({ position: 1 });
  res.json({ lessons });
});

// Add a lesson at the end
router.post("/", requireRole("instructor"), async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (isArchived(course, res)) return;

  const { title, content } = req.body || {};
  if (!clean(title) || !clean(content)) {
    return res.status(400).json({ message: "Title and content are required" });
  }

  const last = await Lesson.findOne({ course: course._id }).sort({ position: -1 });
  const lesson = await Lesson.create({
    course: course._id,
    title: clean(title),
    content: clean(content),
    position: last ? last.position + 1 : 1,
  });
  await logActivity(course._id, req.user._id, "edited", { lesson: "added", title: lesson.title });
  res.status(201).json({ lesson });
});


router.put("/reorder", requireRole("instructor"), async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (isArchived(course, res)) return;

  const order = (req.body || {}).order;
  if (!Array.isArray(order)) {
    return res.status(400).json({ message: "order must be a list of lesson ids" });
  }

  const lessons = await Lesson.find({ course: course._id });
  const existing = lessons.map((l) => String(l._id)).sort();
  const given = order.map(String).sort();
  const sameSet = existing.length === given.length && existing.every((id, i) => id === given[i]);
  if (!sameSet) {
    return res
      .status(400)
      .json({ message: "order must list every lesson of this course exactly once" });
  }

  await Lesson.bulkWrite(
    order.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { position: i + 1 } } }))
  );
  await logActivity(course._id, req.user._id, "edited", { lesson: "reordered" });
  const updated = await Lesson.find({ course: course._id }).sort({ position: 1 });
  res.json({ lessons: updated });
});

// edit title and/or content--------------------------------------
router.put("/:lessonId", requireRole("instructor"), async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (isArchived(course, res)) return;
  const lesson = await findLesson(req, res, course);
  if (!lesson) return;

  const changed = [];
  for (const field of ["title", "content"]) {
    if (req.body && req.body[field] !== undefined) {
      const value = clean(req.body[field]);
      if (!value) return res.status(400).json({ message: `${field} cannot be empty` });
      if (value !== lesson[field]) {
        lesson[field] = value;
        changed.push(field);
      }
    }
  }
  if (changed.length === 0) return res.json({ lesson });

  await lesson.save();
  await logActivity(course._id, req.user._id, "edited", {
    lesson: "edited",
    title: lesson.title,
    fields: changed,
  });
  res.json({ lesson });
});

// remove a lesson and then close the gap in positions---------------
router.delete("/:lessonId", requireRole("instructor"), async (req, res) => {
  const course = await findCourse(req, res);
  if (!course) return;
  if (isArchived(course, res)) return;
  const lesson = await findLesson(req, res, course);
  if (!lesson) return;

  const count = await Lesson.countDocuments({ course: course._id });
  if (course.status === "published" && count === 1) {
    return res.status(409).json({
      message: "A published course must keep at least one lesson. Archive the course instead.",
    });
  }

  await Lesson.deleteOne({ _id: lesson._id });
  const remaining = await Lesson.find({ course: course._id }).sort({ position: 1 });
  if (remaining.length > 0) {
    await Lesson.bulkWrite(
      remaining.map((l, i) => ({ updateOne: { filter: { _id: l._id }, update: { position: i + 1 } } }))
    );
  }
  await logActivity(course._id, req.user._id, "edited", { lesson: "removed", title: lesson.title });
  res.json({ message: "Lesson removed" });
});

module.exports = router;