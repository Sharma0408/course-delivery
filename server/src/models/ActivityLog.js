const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["created", "edited", "published", "archived", "restored", "comment"],
      required: true,
    },
    details: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } } // no update, entries never change
);

activitySchema.index({ course: 1, createdAt: -1 });

const refuse = function () {
  throw new Error("Activity log entries cannot be changed or deleted");
};

activitySchema.pre(
  [
    "updateOne",
    "updateMany",
    "findOneAndUpdate",
    "findOneAndReplace",
    "replaceOne",
    "findOneAndDelete",
    "deleteOne",
    "deleteMany",
  ],
  refuse
);
activitySchema.pre("deleteOne", { document: true, query: false }, refuse);
activitySchema.pre("save", function () {
  if (!this.isNew) throw new Error("Activity log entries cannot be changed or deleted");
});

module.exports = mongoose.model("ActivityLog", activitySchema);

//details holds extra information