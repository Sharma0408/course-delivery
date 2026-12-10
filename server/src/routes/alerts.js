const express = require("express");
const mongoose = require("mongoose");
const AlertDismissal = require("../models/AlertDismissal");
const { requireAuth, requireRole } = require("../middleware/auth");
const { getActiveAlerts } = require("../utils/alerts");
const router = express.Router();
router.use(requireAuth, requireRole("instructor")); 


// The alerts list
router.get("/", async (req, res) => {
  const alerts = await getActiveAlerts();
  res.json({ count: alerts.length, alerts });
});


router.get("/count", async (req, res) => {
  const alerts = await getActiveAlerts();
  res.json({ count: alerts.length });
});


// Dismiss the alert for one learner on one course
router.post("/dismiss", async (req, res) => {
  const { learnerId, courseId } = req.body || {};
  if (!mongoose.isValidObjectId(learnerId) || !mongoose.isValidObjectId(courseId)) {
    return res.status(400).json({ message: "learnerId and courseId are required" });
  }

  const alerts = await getActiveAlerts();
  const match = alerts.find(
    (a) => String(a.learner._id) === String(learnerId) && String(a.course._id) === String(courseId)
  );
  if (!match) {
    return res.status(404).json({ message: "There is no active alert for that learner and course" });
  }

  await AlertDismissal.findOneAndUpdate(
    { learner: learnerId, course: courseId },
    { dismissedAt: new Date(), dismissedBy: req.user._id },
    { upsert: true, setDefaultsOnInsert: true }
  );
  res.json({ message: "Alert dismissed", count: alerts.length - 1 });
});

module.exports = router;