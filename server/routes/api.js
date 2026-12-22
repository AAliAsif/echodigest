const express = require("express");
const pool = require("../config/db");

const router = express.Router();

router.get("/categories", async function (req, res) {
  const [categories] = await pool.execute(
    "SELECT category_id AS id, name, slug, description FROM categories ORDER BY category_id"
  );
  res.json({ success: true, data: categories });
});

router.get("/podcasts", async function (req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const categoryName = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const conditions = [];
  const values = [];

  if (categoryName) {
    const [matchingCategories] = await pool.execute(
      "SELECT category_id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1",
      [categoryName]
    );
    if (matchingCategories.length === 0) {
      return res.status(400).json({ success: false, error: "Unknown category." });
    }
    conditions.push("c.category_id = ?");
    values.push(matchingCategories[0].category_id);
  }

  if (search) {
    const term = "%" + search + "%";
    conditions.push("(p.title LIKE ? OR e.title LIKE ? OR c.name LIKE ? OR p.description LIKE ?)");
    values.push(term, term, term, term);
  }

  const whereClause = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
  const sql =
    "SELECT e.episode_id AS id, p.title AS `show`, e.title, c.name AS category, c.slug AS style, " +
    "p.description, e.duration_minutes AS duration, COALESCE(s.read_time_minutes, 5) AS readTime " +
    "FROM episodes e JOIN podcasts p ON p.podcast_id = e.podcast_id " +
    "JOIN categories c ON c.category_id = p.category_id " +
    "LEFT JOIN summaries s ON s.episode_id = e.episode_id" + whereClause + " ORDER BY e.episode_id";
  const [episodes] = await pool.execute(sql, values);
  res.json({ success: true, count: episodes.length, data: episodes });
});

router.get("/episodes/:id", async function (req, res) {
  const episodeId = Number(req.params.id);
  if (!Number.isInteger(episodeId) || episodeId < 1) {
    return res.status(400).json({ success: false, error: "Episode ID must be a positive number." });
  }

  const [rows] = await pool.execute(
    "SELECT e.episode_id AS id, p.title AS `show`, e.title, c.name AS category, c.slug AS style, " +
    "p.description, e.duration_minutes AS duration, s.summary_text AS summary, " +
    "COALESCE(s.read_time_minutes, 5) AS readTime " +
    "FROM episodes e JOIN podcasts p ON p.podcast_id = e.podcast_id " +
    "JOIN categories c ON c.category_id = p.category_id " +
    "LEFT JOIN summaries s ON s.episode_id = e.episode_id WHERE e.episode_id = ? LIMIT 1",
    [episodeId]
  );

  if (rows.length === 0) {
    return res.status(404).json({ success: false, error: "Episode not found." });
  }

  const [takeawayRows] = await pool.execute(
    "SELECT takeaway_text FROM takeaways WHERE episode_id = ? ORDER BY sort_order, takeaway_id",
    [episodeId]
  );
  const episode = rows[0];
  episode.takeaways = takeawayRows.map(function (row) { return row.takeaway_text; });
  res.json({ success: true, data: episode });
});

module.exports = router;
