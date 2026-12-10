require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const mongoose = require("mongoose");
const ActivityLog = require("../models/ActivityLog");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const entry = await ActivityLog.findOne();
  if (!entry) return console.log("No log entries yet. Create a course first.");

  try {
    await ActivityLog.updateOne({ _id: entry._id }, { type: "edited" });
    console.log("PROBLEM: update was allowed");
  } catch (e) {
    console.log("Update blocked:", e.message);
  }
  try {
    await ActivityLog.deleteOne({ _id: entry._id });
    console.log("PROBLEM: delete was allowed");
  } catch (e) {
    console.log("Delete blocked:", e.message);
  }
  await mongoose.disconnect();
}

main();
