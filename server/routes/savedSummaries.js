const express = require("express");
const pool = require("../config/db");

const router = express.Router();
function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ success: false, error: "Please log in to save generated summaries." });
  next();
}
router.use(requireLogin);

router.get("/", async function (req, res) {
  const result = await pool.query(
    'SELECT saved_summary_id AS id, title, source_url AS "sourceUrl", summary_text AS "summaryText", created_at AS "savedAt" FROM saved_summaries WHERE user_id = $1 ORDER BY created_at DESC',
    [req.session.user.id]
  );
  res.json({ success: true, count: result.rowCount, data: result.rows });
});

router.post("/", async function (req, res) {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const summary = typeof req.body?.summary === "string" ? req.body.summary.trim() : "";
  const sourceUrl = typeof req.body?.sourceUrl === "string" ? req.body.sourceUrl.trim() : "";
  if (!title || title.length > 200) return res.status(400).json({ success: false, error: "Enter a title up to 200 characters." });
  if (!summary || summary.length > 50000) return res.status(400).json({ success: false, error: "A generated summary is required and must be under 50,000 characters." });
  if (sourceUrl.length > 2048) return res.status(400).json({ success: false, error: "Source link is too long." });
  if (sourceUrl) {
    try {
      const parsed = new URL(sourceUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("invalid protocol");
    } catch { return res.status(400).json({ success: false, error: "Source link must be an HTTP or HTTPS URL." }); }
  }
  const result = await pool.query(
    'INSERT INTO saved_summaries (user_id, title, source_url, summary_text) VALUES ($1, $2, $3, $4) RETURNING saved_summary_id AS id, title, source_url AS "sourceUrl", summary_text AS "summaryText", created_at AS "savedAt"',
    [req.session.user.id, title, sourceUrl || null, summary]
  );
  res.status(201).json({ success: true, data: result.rows[0] });
});

router.delete("/:id", async function (req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, error: "Summary ID must be a positive number." });
  const result = await pool.query("DELETE FROM saved_summaries WHERE saved_summary_id = $1 AND user_id = $2", [id, req.session.user.id]);
  if (!result.rowCount) return res.status(404).json({ success: false, error: "Saved summary not found." });
  res.json({ success: true, message: "Generated summary removed from your library." });
});

module.exports = router;
