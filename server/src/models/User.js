const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["instructor", "learner"], default: "learner" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);

//unique: true creates the database index that stops two accounts sharing an email. enum rejects any role other than the two we allow.