require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function main() {
  const [name, email, password, role] = process.argv.slice(2);
  if (!name || !email || !password || !role) {
    console.log('Usage: node src/scripts/createUser.js "Name" email password instructor|learner');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ name, email, passwordHash, role });
  console.log(`Created ${role}: ${email}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});