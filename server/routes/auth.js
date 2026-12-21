const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const router = express.Router();

function publicUser(user) {
  return { id: user.user_id, fullName: user.full_name, email: user.email };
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

router.get("/me", function (req, res) {
  res.json({ success: true, user: req.session.user || null });
});

router.post("/register", async function (req, res) {
  const fullName = typeof req.body.fullName === "string" ? req.body.fullName.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (fullName.length < 2 || fullName.length > 100) {
    return res.status(400).json({ success: false, error: "Enter a name between 2 and 100 characters." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
    return res.status(400).json({ success: false, error: "Enter a valid email address." });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ success: false, error: "Password must be at least 8 characters and no more than 72 bytes." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const [result] = await pool.execute(
      "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
      [fullName, email, passwordHash]
    );
    const user = { user_id: result.insertId, full_name: fullName, email: email };
    await beginUserSession(req, user);
    res.status(201).json({ success: true, user: publicUser(user) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, error: "An account with that email already exists." });
    }
    throw error;
  }
});

router.post("/login", async function (req, res) {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!email || !password) {
    return res.status(400).json({ success: false, error: "Enter your email and password." });
  }

  const [users] = await pool.execute(
    "SELECT user_id, full_name, email, password_hash FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  if (users.length === 0 || !(await bcrypt.compare(password, users[0].password_hash))) {
    return res.status(401).json({ success: false, error: "Email or password is incorrect." });
  }

  await beginUserSession(req, users[0]);
  res.json({ success: true, user: publicUser(users[0]) });
});

router.post("/logout", function (req, res, next) {
  req.session.destroy(function (error) {
    if (error) return next(error);
    res.clearCookie("echodigest.sid", { httpOnly: true, sameSite: "lax" });
    res.json({ success: true, message: "You are logged out." });
  });
});

module.exports = router;
