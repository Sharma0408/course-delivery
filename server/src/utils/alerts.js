const Enrollment = require("../models/Enrollment");
const AlertDismissal = require("../models/AlertDismissal");

const INACTIVITY_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

// Everything that should currently show as an alert
async function getActiveAlerts(now = new Date()) {
  
    // "More than 14 days" means last progress is strictly older than this moment
  const cutoff = new Date(now.getTime() - INACTIVITY_DAYS * DAY_MS);

  const quiet = await Enrollment.find({
    progress: "in_progress",
    lastProgressAt: { $lt: cutoff },
  })
    .sort({ lastProgressAt: 1 }) // longest quiet first
    .populate("learner", "name email")
    .populate("course", "title status");

  // Archived courses are paused, so learners can't make progress there. No alerts for them.
  
  const live = quiet.filter((e) => e.learner && e.course && e.course.status === "published");
  if (live.length === 0) return [];

  const dismissals = await AlertDismissal.find({
    learner: { $in: live.map((e) => e.learner._id) },
    course: { $in: live.map((e) => e.course._id) },
  });
  const dismissedAt = new Map(dismissals.map((d) => [`${d.learner}:${d.course}`, d.dismissedAt]));

  return live
    .filter((e) => {
      const when = dismissedAt.get(`${e.learner._id}:${e.course._id}`);

      // Show it if never dismissed, or if the learner made progress AFTER the dismissal
      return !when || e.lastProgressAt > when;
    })
    .map((e) => ({
      learner: e.learner,
      course: { _id: e.course._id, title: e.course.title },
      lastProgressAt: e.lastProgressAt,
      daysInactive: Math.floor((now.getTime() - e.lastProgressAt.getTime()) / DAY_MS),
    }));
}

module.exports = { getActiveAlerts, INACTIVITY_DAYS };