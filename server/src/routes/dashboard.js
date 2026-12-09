const express = require("express");
const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth, requireRole("instructor")); 

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const WEEKS = 8;


function startOfWeekUTC(now) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  return new Date(day.getTime() - daysSinceMonday * DAY_MS);
}

router.get("/", async (req, res) => {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const firstWeek = new Date(startOfWeekUTC(now).getTime() - (WEEKS - 1) * WEEK_MS);

  const [
    totalLearners,
    publishedCourses,
    completionsThisMonth,
    learnersInProgress,
    countsByCourseAndState,
    recentCompletions,
  ] = await Promise.all([
    User.countDocuments({ role: "learner" }),
    Course.countDocuments({ status: "published" }),
    Enrollment.countDocuments({ completedAt: { $gte: monthStart } }),
    Enrollment.distinct("learner", { progress: "in_progress" }),
    Enrollment.aggregate([
      { $group: { _id: { course: "$course", progress: "$progress" }, count: { $sum: 1 } } },
    ]),
    Enrollment.find({ completedAt: { $gte: firstWeek } }).select("completedAt").lean(),
  ]);

  // Enrollments by course and by state
  const perCourse = new Map();
  const progressTotals = { not_started: 0, in_progress: 0, completed: 0 };
  for (const row of countsByCourseAndState) {
    const key = String(row._id.course);
    if (!perCourse.has(key)) perCourse.set(key, { not_started: 0, in_progress: 0, completed: 0 });
    perCourse.get(key)[row._id.progress] = row.count;
    progressTotals[row._id.progress] += row.count;
  }
  const courses = await Course.find({ _id: { $in: [...perCourse.keys()] } })
    .select("title status")
    .lean();
  const enrollmentsByCourse = courses
    .map((c) => {
      const s = perCourse.get(String(c._id));
      return {
        courseId: c._id,
        title: c.title,
        status: c.status,
        ...s,
        total: s.not_started + s.in_progress + s.completed,
      };
    })
    .sort((a, b) => b.total - a.total);

  // Completions per week, with empty weeks filled in as 0
  const completionsByWeek = Array.from({ length: WEEKS }, (_, i) => ({
    weekStart: new Date(firstWeek.getTime() + i * WEEK_MS).toISOString().slice(0, 10),
    count: 0,
  }));
  for (const e of recentCompletions) {
    const i = Math.floor((e.completedAt.getTime() - firstWeek.getTime()) / WEEK_MS);
    if (i >= 0 && i < WEEKS) completionsByWeek[i].count++;
  }

  res.json({
    headline: {
      totalLearners,
      publishedCourses,
      completionsThisMonth,
      learnersInProgress: learnersInProgress.length,
    },
    progressTotals,
    enrollmentsByCourse,
    completionsByWeek,
  });
});

module.exports = router;