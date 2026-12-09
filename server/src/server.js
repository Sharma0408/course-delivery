//This loads your secrets, creates the web server, and only starts listening once the database connection succeeds.
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/courses/:courseId/lessons", require("./routes/lessons"));
app.use("/api/courses", require("./routes/courses"));
app.use("/api/courses", require("./routes/courses"));
app.use("/api/enrollments", require("./routes/enrollments"));
app.use("/api/alerts", require("./routes/alerts")); 
app.use("/api/dashboard", require("./routes/dashboard"));
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(process.env.PORT, () => console.log("Server running"));
  })
  .catch((err) => console.error(err));