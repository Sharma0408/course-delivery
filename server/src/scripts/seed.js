require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const Enrollment = require("../models/Enrollment");
const ActivityLog = require("../models/ActivityLog");
const AlertDismissal = require("../models/AlertDismissal");

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);
const PASSWORD = "Demo@12345";

const INSTRUCTORS = [
  ["Meera Nair", "instructor@example.com"],
  ["Rahul Verma", "instructor2@example.com"],
  ["Divya Sharma", "divya@example.com"],
];
const LEARNERS = [
  ["Demo Learner", "learner@example.com"],
  ["Aarav Mehta", "aarav@example.com"],
  ["Diya Kapoor", "diya@example.com"],
  ["Kabir Singh", "kabir@example.com"],
  ["Anaya Iyer", "anaya@example.com"],
  ["Vihaan Gupta", "vihaan@example.com"],
  ["Ira Joshi", "ira@example.com"],
  ["Reyansh Das", "reyansh@example.com"],
  ["Saanvi Rao", "saanvi@example.com"],
  ["Arjun Malhotra", "arjun@example.com"],
  ["Myra Khan", "myra@example.com"],
  ["Zoya Ali", "zoya@example.com"],
];

// age = days since created
const COURSES = [
  { title: "Fire Safety Essentials", category: "Compliance", status: "published", instructor: 0, age: 60,
    lessons: ["Why fire safety matters", "Know your exits", "Using a fire extinguisher", "What to do in an emergency"] },
  { title: "Data Protection and Privacy", category: "Compliance", status: "published", instructor: 0, age: 55,
    lessons: ["What counts as personal data", "Handling data safely", "Spotting phishing", "Reporting a data incident", "Quick knowledge check"] },
  { title: "Welcome to the Company", category: "Onboarding", status: "published", instructor: 1, age: 50,
    lessons: ["Our story and values", "Tools you will use", "Who to ask for help"] },
  { title: "Effective Communication", category: "Skills", status: "published", instructor: 1, age: 40,
    lessons: ["Listening well", "Writing clear emails", "Running a short meeting", "Giving feedback"] },
  { title: "Intro to Project Management", category: "Skills", status: "published", instructor: 0, age: 30,
    lessons: ["What is a project", "Planning and scope", "Tracking progress", "Closing a project"] },
  { title: "Remote Work Handbook", category: "Onboarding", status: "draft", instructor: 1, age: 10,
    lessons: ["Setting up your space", "Staying connected"] },
  { title: "Leadership Basics", category: "Skills", status: "draft", instructor: 0, age: 5, lessons: [] },
  { title: "Legacy Systems Training", category: "Skills", status: "archived", instructor: 0, age: 70, archivedAge: 20,
    lessons: ["The old ordering system", "Migrating records", "Retiring the system"] },
];

const PLAN = [
  [0, 0, "completed", 3],
  [0, 2, "completed", 8],
  [0, 1, "in_progress", 2, 2],
  [0, 3, "not_started"],
  [1, 0, "completed", 10],
  [1, 2, "completed", 15],
  [1, 4, "in_progress", 1, 5],
  [2, 0, "completed", 17],
  [2, 1, "in_progress", 3, 20], // ALERT
  [3, 0, "completed", 24],
  [3, 3, "in_progress", 1, 18], // ALERT
  [4, 1, "completed", 6],
  [4, 4, "in_progress", 2, 1],
  [4, 7, "completed", 52],
  [5, 1, "completed", 13],
  [5, 2, "in_progress", 1, 16], // ALERT
  [6, 2, "completed", 20],
  [6, 3, "not_started"],
  [6, 7, "in_progress", 1, 30], // archived course, so no alert
  [7, 2, "completed", 27],
  [7, 4, "not_started"],
  [8, 2, "completed", 34],
  [8, 3, "in_progress", 2, 4],
  [9, 3, "completed", 41],
  [9, 0, "in_progress", 2, 25], // alert was dismissed
  [10, 3, "completed", 46],
  [10, 1, "not_started"],
  [11, 4, "completed", 2],
  [11, 0, "not_started"],
];

async function main() {
  if (!process.argv.includes("--reset")) {
    console.log("This DELETES ALL DATA in the database and loads demo data.");
    console.log("To go ahead, run: node src/scripts/seed.js --reset");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);

  await Promise.all([
    User.deleteMany({}),
    Course.deleteMany({}),
    Lesson.deleteMany({}),
    Enrollment.deleteMany({}),
    AlertDismissal.deleteMany({}),
    ActivityLog.collection.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const instructors = await User.insertMany(
    INSTRUCTORS.map(([name, email]) => ({ name, email, passwordHash, role: "instructor" }))
  );
  const learners = await User.insertMany(
    LEARNERS.map(([name, email]) => ({ name, email, passwordHash, role: "learner" }))
  );

  
  const logs = [];
  const log = (course, actor, type, details, when) =>
    logs.push({ course, actor, type, details, createdAt: when });

  const courses = [];
  for (const def of COURSES) {
    const instructor = instructors[def.instructor];
    const doc = await Course.create({
      title: def.title,
      description: `Learn the essentials of ${def.title.toLowerCase()} in a few short lessons.`,
      category: def.category,
      status: def.status,
      instructor: instructor._id,
    });
    const created = daysAgo(def.age);
    await Course.collection.updateOne({ _id: doc._id }, { $set: { createdAt: created, updatedAt: created } });

    const lessons = def.lessons.length
      ? await Lesson.insertMany(
          def.lessons.map((title, i) => ({
            course: doc._id,
            title,
            content: `In this lesson you will learn about: ${title.toLowerCase()}.`,
            position: i + 1,
          }))
        )
      : [];

    log(doc._id, instructor._id, "created", { title: def.title }, created);
    lessons.forEach((l, i) =>
      log(doc._id, instructor._id, "edited", { lesson: "added", title: l.title }, new Date(created.getTime() + (i + 1) * 3600000))
    );
    if (def.status !== "draft") {
      log(doc._id, instructor._id, "published", { from: "draft", to: "published" }, new Date(created.getTime() + DAY));
    }
    if (def.status === "archived") {
      log(doc._id, instructor._id, "archived", { from: "published", to: "archived" }, daysAgo(def.archivedAge));
    }
    courses.push({ doc, lessons });
  }

  log(courses[0].doc._id, learners[0]._id, "comment", { text: "Very clear, thank you!" }, daysAgo(2));
  log(courses[0].doc._id, instructors[0]._id, "comment", { text: "Glad it helped. More safety courses are coming." }, daysAgo(1));
  log(courses[2].doc._id, learners[1]._id, "comment", { text: "Could you add a lesson about the office layout?" }, daysAgo(12));
  await ActivityLog.collection.insertMany(logs);

 
  const counts = new Map();
  const enrollmentDocs = PLAN.map(([l, c, state, a, b]) => {
    const { doc, lessons } = courses[c];
    const learner = learners[l];
    const ids = lessons.map((x) => x._id);
    const e = {
      learner: learner._id,
      course: doc._id,
      enrolledBy: l % 2 ? learner._id : doc.instructor,
      completedLessons: [],
      progress: state,
      lastProgressAt: null,
      completedAt: null,
      __v: 0,
    };
    let enrolledAgo = 3;
    if (state === "completed") {
      e.completedLessons = ids;
      e.lastProgressAt = e.completedAt = daysAgo(a);
      enrolledAgo = a + 7;
    } else if (state === "in_progress") {
      e.completedLessons = ids.slice(0, a);
      e.lastProgressAt = daysAgo(b);
      enrolledAgo = b + 7;
    }
    e.createdAt = e.updatedAt = daysAgo(enrolledAgo);
    counts.set(String(doc._id), (counts.get(String(doc._id)) || 0) + 1);
    return e;
  });
  await Enrollment.collection.insertMany(enrollmentDocs);
  for (const [id, n] of counts) await Course.updateOne({ _id: id }, { enrollmentCount: n });

  // Learner 9 went quiet on course 0, but an instructor dismissed it after their last progress
  await AlertDismissal.create({
    learner: learners[9]._id,
    course: courses[0].doc._id,
    dismissedBy: instructors[0]._id,
    dismissedAt: daysAgo(5),
  });

  console.log("Seeded.");
  console.log(`Instructor: instructor@example.com / ${PASSWORD}`);
  console.log(`Learner:    learner@example.com / ${PASSWORD}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});