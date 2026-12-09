// Draft -> Published -> Archived, and Archived -> Published (restore).
const ALLOWED = {
  draft: ["published"],
  published: ["archived"],
  archived: ["published"],
};

function canMove(from, to) {
  return (ALLOWED[from] || []).includes(to);
}

module.exports = { canMove };