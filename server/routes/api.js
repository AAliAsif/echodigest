const express = require("express");
const pool = require("../config/db");
const router = express.Router();

router.get("/categories", async function (req, res) {
  const result = await pool.query("SELECT category_id AS id, name, slug, description FROM categories WHERE is_published = TRUE ORDER BY category_id");
  res.json({ success: true, data: result.rows });
});

router.get("/podcasts", async function (req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const categoryName = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const conditions = [];
  const values = [];
  if (categoryName) {
    const category = await pool.query("SELECT category_id FROM categories WHERE LOWER(name) = LOWER($1) LIMIT 1", [categoryName]);
    if (category.rows.length === 0) return res.status(400).json({ success: false, error: "Unknown category." });
    values.push(category.rows[0].category_id);
    conditions.push("c.category_id = $" + values.length);
  }
  if (search) {
    const term = "%" + search + "%";
    const start = values.length + 1;
    conditions.push("(p.title ILIKE $" + start + " OR e.title ILIKE $" + (start + 1) + " OR c.name ILIKE $" + (start + 2) + " OR p.description ILIKE $" + (start + 3) + ")");
    values.push(term, term, term, term);
  }
  const whereClause = " WHERE p.is_published = TRUE AND e.is_published = TRUE AND c.is_published = TRUE" + (conditions.length ? " AND " + conditions.join(" AND ") : "");
  const sql = 'SELECT e.episode_id AS id, p.title AS "show", e.title, c.name AS category, c.slug AS style, p.description, p.cover_image_url AS "coverImageUrl", e.duration_minutes AS duration, COALESCE(s.read_time_minutes, 5) AS "readTime" ' +
    "FROM episodes e JOIN podcasts p ON p.podcast_id = e.podcast_id JOIN categories c ON c.category_id = p.category_id LEFT JOIN summaries s ON s.episode_id = e.episode_id" + whereClause + " ORDER BY e.episode_id";
  const result = await pool.query(sql, values);
  res.json({ success: true, count: result.rows.length, data: result.rows });
});

router.get("/episodes/:id", async function (req, res) {
  const episodeId = Number(req.params.id);
  if (!Number.isInteger(episodeId) || episodeId < 1) return res.status(400).json({ success: false, error: "Episode ID must be a positive number." });
  const result = await pool.query(
    'SELECT e.episode_id AS id, p.title AS "show", e.title, c.name AS category, c.slug AS style, p.description, p.cover_image_url AS "coverImageUrl", e.duration_minutes AS duration, s.summary_text AS summary, COALESCE(s.read_time_minutes, 5) AS "readTime" ' +
    "FROM episodes e JOIN podcasts p ON p.podcast_id = e.podcast_id JOIN categories c ON c.category_id = p.category_id LEFT JOIN summaries s ON s.episode_id = e.episode_id WHERE e.episode_id = $1 AND e.is_published = TRUE AND p.is_published = TRUE AND c.is_published = TRUE LIMIT 1",
    [episodeId]
  );
  if (result.rows.length === 0) return res.status(404).json({ success: false, error: "Episode not found." });
  const takeaways = await pool.query("SELECT takeaway_text FROM takeaways WHERE episode_id = $1 ORDER BY sort_order, takeaway_id", [episodeId]);
  const episode = result.rows[0];
  episode.takeaways = takeaways.rows.map(function (row) { return row.takeaway_text; });
  res.json({ success: true, data: episode });
});

module.exports = router;
