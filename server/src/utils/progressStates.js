const ALLOWED = {
  not_started: ["in_progress"],
  in_progress: ["completed"],
  completed: [],
};

// Returns null if the move was made, or a message explaining why it was refused.
function moveProgress(enrollment, target, now = new Date()) {
  const allowed = ALLOWED[enrollment.progress] || [];
  if (!allowed.includes(target)) {
    return `Progress cannot move from ${enrollment.progress} to ${target}`;
  }
  enrollment.progress = target;
  if (target === "completed") enrollment.completedAt = now;
  return null;
}

module.exports = { moveProgress };