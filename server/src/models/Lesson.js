const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
  },
  { timestamps: true }
);


lessonSchema.index({ course: 1, position: 1 });

module.exports = mongoose.model("Lesson", lessonSchema);

// Not unique on purpose: reordering moves positions one at a time,
// so a unique index would reject the in-between states.