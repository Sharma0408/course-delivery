const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    enrolledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    completedLessons: [{ type: mongoose.Schema.Types.ObjectId, ref: "Lesson" }],
    progress: {
      type: String,
      enum: ["not_started", "in_progress", "completed"],
      default: "not_started",
    },
    lastProgressAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One enrollment per learner per course. This is what stops double enrolment.
enrollmentSchema.index({ learner: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ course: 1 });

enrollmentSchema.index({ progress: 1, lastProgressAt: 1 });

module.exports = mongoose.model("Enrollment", enrollmentSchema);