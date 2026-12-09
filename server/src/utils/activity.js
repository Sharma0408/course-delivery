const ActivityLog = require("../models/ActivityLog");

function logActivity(course, actor, type, details = null) {
  return ActivityLog.create({ course, actor, type, details });
}

module.exports = { logActivity };