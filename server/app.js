require("dotenv").config();
const express = require("express");
const session = require("express-session");
const path = require("path");
const apiRoutes = require("./routes/api");
const authRoutes = require("./routes/auth");
const favoriteRoutes = require("./routes/favorites");
const savedSummaryRoutes = require("./routes/savedSummaries");
const summarizeRoutes = require("./routes/summarize");
const adminRoutes = require("./routes/admin");
const pool = require("./config/db");

const app = express();
const port = process.env.PORT || 3000;
const clientFolder = path.join(__dirname, "..", "client");
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.startsWith("replace_with_")) {
  console.error("Set a private SESSION_SECRET in server/.env before starting EchoDigest.");
  process.exit(1);
}

app.use(express.json({ limit: "100kb" }));
app.use(session({
  name: "echodigest.sid",
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 24
  }
}));
app.get("/api/health", async function (req, res) {
  await pool.query("SELECT 1");
  res.json({ success: true, database: "connected" });
});
app.use("/api", apiRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/saved-summaries", savedSummaryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/summarize", summarizeRoutes);

// Serve the existing frontend from the same origin as the API.
app.use(express.static(clientFolder));

// Keep unknown API addresses in a predictable JSON format.
app.use("/api", function (req, res) {
  res.status(404).json({ success: false, error: "API endpoint not found." });
});

app.use(function (req, res) {
  res.status(404).json({ success: false, error: "Page not found." });
});

app.use(function (error, req, res, next) {
  console.error("Request error:", error.message);
  const status = error.status || 500;
  const message = error.expose ? error.message : "The server could not complete the request. Check the server and API configuration.";
  res.status(status).json({ success: false, error: message });
});

app.listen(port, function () {
  console.log("EchoDigest server is running at http://localhost:" + port);
  console.log("Try http://localhost:" + port + "/api/categories");
});
