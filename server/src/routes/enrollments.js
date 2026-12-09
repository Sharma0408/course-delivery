const express = require("express");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const { requireAuth, requireRole } = require("../middleware/auth");
const { moveProgress } = require("../utils/progressStates");
const { enrolLearner } = require("../utils/enrollment");
const { toCsv } = require("../utils/csv");
const router = express.Router();
router.use(requireAuth);

async function findCourseById(id) {
  return mongoose.isValidObjectId(id) ? Course.findById(id) : null;
}

// Map of courseId, set of that course's current lesson ids
async function lessonIdsByCourse(courseIds) {
  const lessons = await Lesson.find({ course: { $in: courseIds } }).select("_id course");
  const map = new Map();
  for (const l of lessons) {
    const key = String(l.course);
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(String(l._id));
  }
  return map;
}

// Only counts lessons that still exist (an instructor may have removed some)
function countDone(enrollment, lessonIds) {
  if (!lessonIds) return 0;
  return enrollment.completedLessons.filter((id) => lessonIds.has(String(id))).length;
}

// Learner enrols themselves
router.post("/self", requireRole("learner"), async (req, res) => {
  const course = await findCourseById((req.body || {}).courseId);
  if (!course || course.status !== "published") {
    return res.status(404).json({ message: "Course not found" });
  }
  const result = await enrolLearner(course, req.user._id, req.user._id);
  if (!result.created) {
    return res.status(409).json({ message: "You are already enrolled in this course" });
  }
  res.status(201).json({ enrollment: result.enrollment });
});

// Instructor enrols a learner by email
router.post("/", requireRole("instructor"), async (req, res) => {
  const { courseId, email } = req.body || {};
  const course = await findCourseById(courseId);
  if (!course) return res.status(404).json({ message: "Course not found" });
  if (course.status !== "published") {
    return res.status(409).json({ message: "Learners can only be enrolled in a published course" });
  }

  const learner =
    typeof email === "string"
      ? await User.findOne({ email: email.trim().toLowerCase(), role: "learner" })
      : null;
  if (!learner) return res.status(404).json({ message: "No learner with that email" });

  const result = await enrolLearner(course, learner._id, req.user._id);
  if (!result.created) {
    return res.status(409).json({ message: "That learner is already enrolled in this course" });
  }
  res.status(201).json({ enrollment: result.enrollment });
});

// A learner's own list of courses, with progress in each
router.get("/mine", requireRole("learner"), async (req, res) => {
  const enrollments = await Enrollment.find({ learner: req.user._id })
    .sort({ createdAt: -1 })
    .populate("course", "title description category status");
  const lessonMap = await lessonIdsByCourse(enrollments.map((e) => e.course._id));

  const items = enrollments.map((e) => {
    const ids = lessonMap.get(String(e.course._id));
    return {
      id: e._id,
      course: e.course,
      progress: e.progress,
      lessonsDone: countDone(e, ids),
      lessonsTotal: ids ? ids.size : 0,
       completedLessonIds: e.completedLessons.map(String),
      lastProgressAt: e.lastProgressAt,
      completedAt: e.completedAt,
      enrolledAt: e.createdAt,
    };
  });
  res.json({ enrollments: items });
});

// Instructor: every learner enrolled in one course, with progress
router.get("/course/:courseId", requireRole("instructor"), async (req, res) => {
  const course = await findCourseById(req.params.courseId);
  if (!course) return res.status(404).json({ message: "Course not found" });

  const enrollments = await Enrollment.find({ course: course._id })
    .sort({ createdAt: -1 })
    .populate("learner", "name email");
  const ids = (await lessonIdsByCourse([course._id])).get(String(course._id));

  const items = enrollments.map((e) => ({
    id: e._id,
    learner: e.learner,
    progress: e.progress,
    lessonsDone: countDone(e, ids),
    lessonsTotal: ids ? ids.size : 0,
    lastProgressAt: e.lastProgressAt,
    completedAt: e.completedAt,
    enrolledAt: e.createdAt,
  }));
  res.json({ course: { id: course._id, title: course.title }, enrollments: items });
});

// Learner marks a lesson done. The server decides how progress moves.
router.post(
  "/course/:courseId/lessons/:lessonId/complete",
  requireRole("learner"),
  async (req, res) => {
    const { courseId, lessonId } = req.params;
    const course = await findCourseById(courseId);
    const enrollment = course
      ? await Enrollment.findOne({ learner: req.user._id, course: course._id })
      : null;
    if (!enrollment) {
      return res.status(404).json({ message: "You are not enrolled in this course" });
    }
    if (course.status !== "published") {
      return res.status(409).json({ message: `This course is ${course.status}, so progress is paused` });
    }
    if (enrollment.progress === "completed") {
      return res.status(409).json({ message: "You have already completed this course" });
    }

    const lesson = mongoose.isValidObjectId(lessonId)
      ? await Lesson.findOne({ _id: lessonId, course: course._id })
      : null;
    if (!lesson) return res.status(404).json({ message: "Lesson not found" });

    const lessons = await Lesson.find({ course: course._id }).select("_id");
    const summary = () => {
      const done = new Set(enrollment.completedLessons.map(String));
      return {
        progress: enrollment.progress,
        lessonsDone: lessons.filter((l) => done.has(String(l._id))).length,
        lessonsTotal: lessons.length,
        lastProgressAt: enrollment.lastProgressAt,
        completedAt: enrollment.completedAt,
      };
    };

    // Marking the same lesson twice changes nothing
    if (enrollment.completedLessons.some((id) => String(id) === String(lesson._id))) {
      return res.json({ enrollment: summary() });
    }

    const now = new Date();
    enrollment.completedLessons.addToSet(lesson._id);
    enrollment.lastProgressAt = now;

    if (enrollment.progress === "not_started") {
      const problem = moveProgress(enrollment, "in_progress", now);
      if (problem) return res.status(409).json({ message: problem });
    }

    const done = new Set(enrollment.completedLessons.map(String));
    const allDone = lessons.length > 0 && lessons.every((l) => done.has(String(l._id)));
    if (allDone) {
      const problem = moveProgress(enrollment, "completed", now);
      if (problem) return res.status(409).json({ message: problem });
    }

    await enrollment.save();
    res.json({ enrollment: summary() });
  }
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BULK = 500;

// Accepts  emails: [...]  text: "a@x.com, b@x.com\nc@x.com" 
function parseEmails(body) {
  let items = [];
  if (Array.isArray(body.emails)) items = body.emails.map(String);
  else if (typeof body.text === "string") items = body.text.split(/[\s,;]+/);

  const seen = new Set();
  const emails = [];
  let duplicates = 0;
  for (const raw of items) {
    const email = raw.trim().toLowerCase();
    if (!email) continue;
    if (seen.has(email)) {
      duplicates++;
      continue;
    }
    seen.add(email);
    emails.push(email);
  }
  return { emails, duplicates };
}

// Bulk enrol. Reports one result per address.
router.post("/bulk", requireRole("instructor"), async (req, res) => {
  const body = req.body || {};
  const course = await findCourseById(body.courseId);
  if (!course) return res.status(404).json({ message: "Course not found" });
  if (course.status !== "published") {
    return res.status(409).json({ message: "Learners can only be enrolled in a published course" });
  }

  const { emails, duplicates } = parseEmails(body);
  if (emails.length === 0) {
    return res.status(400).json({ message: "Provide at least one email address" });
  }
  if (emails.length > MAX_BULK) {
    return res.status(400).json({ message: `Provide at most ${MAX_BULK} addresses at a time` });
  }

  // One query to find all matching learners
  const valid = emails.filter((e) => EMAIL_RE.test(e));
  const learners = await User.find({ email: { $in: valid }, role: "learner" }).select("_id email");
  const byEmail = new Map(learners.map((l) => [l.email, l]));

  const results = [];
  for (const email of emails) {
    if (!EMAIL_RE.test(email)) {
      results.push({ email, status: "unknown", reason: "Not a valid email address" });
      continue;
    }
    const learner = byEmail.get(email);
    if (!learner) {
      results.push({ email, status: "unknown", reason: "No learner account with this email" });
      continue;
    }
    const outcome = await enrolLearner(course, learner._id, req.user._id);
    results.push({ email, status: outcome.created ? "enrolled" : "already_enrolled" });
  }

  const summary = { enrolled: 0, already_enrolled: 0, unknown: 0 };
  for (const r of results) summary[r.status]++;
  res.json({ summary, duplicatesIgnored: duplicates, results });
});

// CSV of every enrolled learner's progress in one course
router.get("/course/:courseId/export", requireRole("instructor"), async (req, res) => {
  const course = await findCourseById(req.params.courseId);
  if (!course) return res.status(404).json({ message: "Course not found" });

  const enrollments = await Enrollment.find({ course: course._id })
    .sort({ createdAt: 1 })
    .populate("learner", "name email");
  const ids = (await lessonIdsByCourse([course._id])).get(String(course._id));
  const total = ids ? ids.size : 0;

  const rows = [
    ["Learner", "Email", "Progress", "Lessons completed", "Total lessons", "Enrolled on", "Last progress", "Completed on"],
    ...enrollments.map((e) => [
      e.learner ? e.learner.name : "",
      e.learner ? e.learner.email : "",
      e.progress,
      countDone(e, ids),
      total,
      e.createdAt,
      e.lastProgressAt,
      e.completedAt,
    ]),
  ];

  const slug =
    course.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) ||
    "course";
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="progress-${slug}.csv"`);
  res.send(toCsv(rows));
});

module.exports = router;