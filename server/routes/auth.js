const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const router = express.Router();

function publicUser(user) {
  return { id: user.user_id, fullName: user.full_name, email: user.email, role: user.role || "user" };
}

function beginUserSession(req, user) {
  return new Promise(function (resolve, reject) {
    req.session.regenerate(function (error) {
      if (error) return reject(error);
      req.session.user = publicUser(user);
      req.session.save(function (saveError) {
        if (saveError) return reject(saveError);
        resolve();
      });
    });
  });
}

router.get("/me", async function (req, res) {
  const sessionUser = req.session.user;
  if (!sessionUser || !sessionUser.id) return res.json({ success: true, user: null });
  const result = await pool.query("SELECT user_id, full_name, email, role FROM users WHERE user_id = $1 LIMIT 1", [sessionUser.id]);
  if (!result.rowCount) {
    req.session.user = null;
    return res.json({ success: true, user: null });
  }
  const user = publicUser(result.rows[0]);
  req.session.user = user;
  res.json({ success: true, user: user });
});

router.post("/register", async function (req, res) {
  const fullName = typeof req.body.fullName === "string" ? req.body.fullName.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ success: false, error: "Enter a name between 2 and 100 characters." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) return res.status(400).json({ success: false, error: "Enter a valid email address." });
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) return res.status(400).json({ success: false, error: "Password must be at least 8 characters and no more than 72 bytes." });

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const result = await pool.query("INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id, role", [fullName, email, passwordHash]);
    const user = { user_id: result.rows[0].user_id, full_name: fullName, email: email, role: result.rows[0].role };
    await beginUserSession(req, user);
    res.status(201).json({ success: true, user: publicUser(user) });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ success: false, error: "An account with that email already exists." });
    throw error;
  }
});

router.post("/login", async function (req, res) {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!email || !password) return res.status(400).json({ success: false, error: "Enter your email and password." });
  const result = await pool.query("SELECT user_id, full_name, email, password_hash, role FROM users WHERE email = $1 LIMIT 1", [email]);
  if (result.rows.length === 0 || !(await bcrypt.compare(password, result.rows[0].password_hash))) return res.status(401).json({ success: false, error: "Email or password is incorrect." });
  await beginUserSession(req, result.rows[0]);
  res.json({ success: true, user: publicUser(result.rows[0]) });
});

router.post("/logout", function (req, res, next) {
  req.session.destroy(function (error) {
    if (error) return next(error);
    res.clearCookie("echodigest.sid", { httpOnly: true, sameSite: "lax" });
    res.json({ success: true, message: "You are logged out." });
  });
});

module.exports = router;
