const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");

// Tries to enrol a learner. Reports whether it was new or already there.
async function enrolLearner(course, learnerId, enrolledById) {
  try {
    const enrollment = await Enrollment.create({
      learner: learnerId,
      course: course._id,
      enrolledBy: enrolledById,
    });
    await Course.updateOne({ _id: course._id }, { $inc: { enrollmentCount: 1 } });
    return { created: true, enrollment };
  } catch (err) {
    if (err.code === 11000) return { created: false }; // unique index said "already enrolled"
    throw err;
  }
}

module.exports = { enrolLearner };