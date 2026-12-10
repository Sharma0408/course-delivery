const mongoose = require("mongoose");

const alertDismissalSchema = new mongoose.Schema({
  learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  dismissedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  dismissedAt: { type: Date, required: true },
});

// One dismissal record per learner per course. Dismissing again just updates its date.
alertDismissalSchema.index({ learner: 1, course: 1 }, { unique: true });

module.exports = mongoose.model("AlertDismissal", alertDismissalSchema);