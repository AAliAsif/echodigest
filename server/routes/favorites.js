const express = require("express");
const pool = require("../config/db");

const router = express.Router();
function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ success: false, error: "Please log in to use your library." });
  next();
}
router.use(requireLogin);

router.get("/", async function (req, res) {
  const result = await pool.query(
    'SELECT e.episode_id AS id, f.favorite_id AS "favoriteId", p.title AS "show", e.title, c.name AS category, c.slug AS style, p.description, p.cover_image_url AS "coverImageUrl", e.duration_minutes AS duration, COALESCE(s.read_time_minutes, 5) AS "readTime" ' +
    "FROM favorites f JOIN episodes e ON e.episode_id = f.episode_id JOIN podcasts p ON p.podcast_id = e.podcast_id JOIN categories c ON c.category_id = p.category_id LEFT JOIN summaries s ON s.episode_id = e.episode_id WHERE f.user_id = $1 ORDER BY f.saved_at DESC",
    [req.session.user.id]
  );
  res.json({ success: true, count: result.rows.length, data: result.rows });
});

router.post("/", async function (req, res) {
  const episodeId = Number(req.body.episodeId);
  if (!Number.isInteger(episodeId) || episodeId < 1) return res.status(400).json({ success: false, error: "Choose a valid episode." });
  const episode = await pool.query(
    "SELECT e.episode_id FROM episodes e JOIN podcasts p ON p.podcast_id = e.podcast_id JOIN categories c ON c.category_id = p.category_id WHERE e.episode_id = $1 AND e.is_published = TRUE AND p.is_published = TRUE AND c.is_published = TRUE LIMIT 1",
    [episodeId]
  );
  if (episode.rows.length === 0) return res.status(404).json({ success: false, error: "Episode not found." });
  try {
    await pool.query("INSERT INTO favorites (user_id, episode_id) VALUES ($1, $2)", [req.session.user.id, episodeId]);
    res.status(201).json({ success: true, message: "Episode saved to your library." });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ success: false, error: "This episode is already in your library." });
    throw error;
  }
});

router.delete("/:episodeId", async function (req, res) {
  const episodeId = Number(req.params.episodeId);
  if (!Number.isInteger(episodeId) || episodeId < 1) return res.status(400).json({ success: false, error: "Episode ID must be a positive number." });
  const result = await pool.query("DELETE FROM favorites WHERE user_id = $1 AND episode_id = $2", [req.session.user.id, episodeId]);
  if (result.rowCount === 0) return res.status(404).json({ success: false, error: "Saved episode not found." });
  res.json({ success: true, message: "Episode removed from your library." });
});

module.exports = router;
