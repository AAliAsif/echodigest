const express = require("express");
const pool = require("../config/db");

const router = express.Router();

function requireAdmin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ success: false, error: "Please log in first." });
  if (req.session.user.role !== "admin") return res.status(403).json({ success: false, error: "Administrator access is required." });
  next();
}

router.use(requireAdmin);

function positiveId(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function text(value, maxLength, required) {
  if (typeof value !== "string") return required ? null : "";
  const result = value.trim();
  return result.length > maxLength || (required && result.length === 0) ? null : result;
}

function slugify(value) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function publishedValue(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function validImageUrl(value) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function handleConflict(error, res) {
  if (error.code === "23505") return res.status(409).json({ success: false, error: "A record with that name or value already exists." });
  if (error.code === "23503") return res.status(409).json({ success: false, error: "This record is still in use. Remove or move its related records first." });
  throw error;
}

router.get("/categories", async function (req, res) {
  const result = await pool.query("SELECT category_id AS id, name, slug, description, is_published AS \"isPublished\" FROM categories ORDER BY name");
  res.json({ success: true, data: result.rows });
});

router.post("/categories", async function (req, res) {
  const name = text(req.body.name, 50, true);
  const description = text(req.body.description || "", 255, false);
  const slug = name && slugify(name);
  if (!name || !slug) return res.status(400).json({ success: false, error: "Enter a category name that can form a URL slug." });
  try {
    const result = await pool.query("INSERT INTO categories (name, slug, description, is_published) VALUES ($1, $2, $3, $4) RETURNING category_id AS id, name, slug, description, is_published AS \"isPublished\"", [name, slug, description, publishedValue(req.body.isPublished, true)]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) { handleConflict(error, res); }
});

router.put("/categories/:id", async function (req, res) {
  const id = positiveId(req.params.id);
  const name = text(req.body.name, 50, true);
  const description = text(req.body.description || "", 255, false);
  const slug = name && slugify(name);
  if (!id || !name || !slug) return res.status(400).json({ success: false, error: "Enter a valid category ID and name." });
  try {
    const result = await pool.query("UPDATE categories SET name = $1, slug = $2, description = $3, is_published = $4 WHERE category_id = $5 RETURNING category_id AS id, name, slug, description, is_published AS \"isPublished\"", [name, slug, description, publishedValue(req.body.isPublished, true), id]);
    if (!result.rowCount) return res.status(404).json({ success: false, error: "Category not found." });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) { handleConflict(error, res); }
});

router.delete("/categories/:id", async function (req, res) {
  const id = positiveId(req.params.id);
  if (!id) return res.status(400).json({ success: false, error: "Category ID must be a positive number." });
  const used = await pool.query("SELECT 1 FROM podcasts WHERE category_id = $1 LIMIT 1", [id]);
  if (used.rowCount) return res.status(409).json({ success: false, error: "This category has podcasts. Move or remove them before deleting the category." });
  const result = await pool.query("DELETE FROM categories WHERE category_id = $1", [id]);
  if (!result.rowCount) return res.status(404).json({ success: false, error: "Category not found." });
  res.json({ success: true, message: "Category deleted." });
});

router.get("/podcasts", async function (req, res) {
  const result = await pool.query('SELECT p.podcast_id AS id, p.category_id AS "categoryId", c.name AS category, p.title, p.host_name AS "hostName", p.description, p.cover_image_url AS "coverImageUrl", p.is_published AS "isPublished" FROM podcasts p JOIN categories c USING (category_id) ORDER BY p.title');
  res.json({ success: true, data: result.rows });
});

function podcastFields(body) {
  const categoryId = positiveId(body.categoryId);
  const title = text(body.title, 150, true);
  const hostName = text(body.hostName, 100, true);
  const description = text(body.description || "", 10000, false);
  const coverImageUrl = validImageUrl(body.coverImageUrl);
  return categoryId && title && hostName && description !== null && coverImageUrl !== null
    ? [categoryId, title, hostName, description, coverImageUrl || null, publishedValue(body.isPublished, true)]
    : null;
}

router.post("/podcasts", async function (req, res) {
  const fields = podcastFields(req.body);
  if (!fields) return res.status(400).json({ success: false, error: "Check the category, title, host, description and HTTP(S) cover image URL." });
  try {
    const result = await pool.query('INSERT INTO podcasts (category_id, title, host_name, description, cover_image_url, is_published) VALUES ($1, $2, $3, $4, $5, $6) RETURNING podcast_id AS id, category_id AS "categoryId", title, host_name AS "hostName", description, cover_image_url AS "coverImageUrl", is_published AS "isPublished"', fields);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) { handleConflict(error, res); }
});

router.put("/podcasts/:id", async function (req, res) {
  const id = positiveId(req.params.id);
  const fields = podcastFields(req.body);
  if (!id || !fields) return res.status(400).json({ success: false, error: "Check the podcast ID, category, title, host, description and cover image URL." });
  try {
    const result = await pool.query('UPDATE podcasts SET category_id = $1, title = $2, host_name = $3, description = $4, cover_image_url = $5, is_published = $6 WHERE podcast_id = $7 RETURNING podcast_id AS id, category_id AS "categoryId", title, host_name AS "hostName", description, cover_image_url AS "coverImageUrl", is_published AS "isPublished"', [...fields, id]);
    if (!result.rowCount) return res.status(404).json({ success: false, error: "Podcast not found." });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) { handleConflict(error, res); }
});

router.delete("/podcasts/:id", async function (req, res) {
  const id = positiveId(req.params.id);
  if (!id) return res.status(400).json({ success: false, error: "Podcast ID must be a positive number." });
  const hasEpisodes = await pool.query("SELECT 1 FROM episodes WHERE podcast_id = $1 LIMIT 1", [id]);
  if (hasEpisodes.rowCount) return res.status(409).json({ success: false, error: "This podcast has episodes. Remove those episodes first." });
  const result = await pool.query("DELETE FROM podcasts WHERE podcast_id = $1", [id]);
  if (!result.rowCount) return res.status(404).json({ success: false, error: "Podcast not found." });
  res.json({ success: true, message: "Podcast deleted." });
});

router.get("/episodes", async function (req, res) {
  const result = await pool.query('SELECT e.episode_id AS id, e.podcast_id AS "podcastId", p.title AS podcast, e.title, e.episode_number AS "episodeNumber", e.duration_minutes AS "durationMinutes", e.published_date AS "publishedDate", e.is_published AS "isPublished" FROM episodes e JOIN podcasts p USING (podcast_id) ORDER BY e.episode_id');
  res.json({ success: true, data: result.rows });
});

function episodeFields(body) {
  const podcastId = positiveId(body.podcastId);
  const title = text(body.title, 200, true);
  const episodeNumber = body.episodeNumber === "" || body.episodeNumber == null ? null : Number(body.episodeNumber);
  const durationMinutes = body.durationMinutes === "" || body.durationMinutes == null ? null : Number(body.durationMinutes);
  const publishedDate = body.publishedDate || null;
  if (!podcastId || !title || (episodeNumber !== null && (!Number.isInteger(episodeNumber) || episodeNumber < 1)) || (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1))) return null;
  if (publishedDate !== null) {
    if (typeof publishedDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(publishedDate)) return null;
    const parsedDate = new Date(publishedDate + "T00:00:00Z");
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== publishedDate) return null;
  }
  return [podcastId, title, episodeNumber, durationMinutes, publishedDate, publishedValue(body.isPublished, true)];
}

router.post("/episodes", async function (req, res) {
  const fields = episodeFields(req.body);
  if (!fields) return res.status(400).json({ success: false, error: "Check the podcast, title, episode number, duration and published date." });
  const result = await pool.query('INSERT INTO episodes (podcast_id, title, episode_number, duration_minutes, published_date, is_published) VALUES ($1, $2, $3, $4, $5, $6) RETURNING episode_id AS id, podcast_id AS "podcastId", title, episode_number AS "episodeNumber", duration_minutes AS "durationMinutes", published_date AS "publishedDate", is_published AS "isPublished"', fields);
  res.status(201).json({ success: true, data: result.rows[0] });
});

router.put("/episodes/:id", async function (req, res) {
  const id = positiveId(req.params.id);
  const fields = episodeFields(req.body);
  if (!id || !fields) return res.status(400).json({ success: false, error: "Check the episode ID, podcast, title, episode number, duration and date." });
  const result = await pool.query('UPDATE episodes SET podcast_id = $1, title = $2, episode_number = $3, duration_minutes = $4, published_date = $5, is_published = $6 WHERE episode_id = $7 RETURNING episode_id AS id, podcast_id AS "podcastId", title, episode_number AS "episodeNumber", duration_minutes AS "durationMinutes", published_date AS "publishedDate", is_published AS "isPublished"', [...fields, id]);
  if (!result.rowCount) return res.status(404).json({ success: false, error: "Episode not found." });
  res.json({ success: true, data: result.rows[0] });
});

router.delete("/episodes/:id", async function (req, res) {
  const id = positiveId(req.params.id);
  if (!id) return res.status(400).json({ success: false, error: "Episode ID must be a positive number." });
  const saved = await pool.query("SELECT 1 FROM favorites WHERE episode_id = $1 LIMIT 1", [id]);
  if (saved.rowCount) return res.status(409).json({ success: false, error: "Users have saved this episode. Unpublish it instead of deleting it." });
  const result = await pool.query("DELETE FROM episodes WHERE episode_id = $1", [id]);
  if (!result.rowCount) return res.status(404).json({ success: false, error: "Episode not found." });
  res.json({ success: true, message: "Episode deleted." });
});

router.get("/episodes/:episodeId/content", async function (req, res) {
  const episodeId = positiveId(req.params.episodeId);
  if (!episodeId) return res.status(400).json({ success: false, error: "Episode ID must be a positive number." });
  const episode = await pool.query("SELECT episode_id FROM episodes WHERE episode_id = $1", [episodeId]);
  if (!episode.rowCount) return res.status(404).json({ success: false, error: "Episode not found." });
  const summary = await pool.query("SELECT summary_text AS text, read_time_minutes AS \"readTimeMinutes\" FROM summaries WHERE episode_id = $1", [episodeId]);
  const takeaways = await pool.query("SELECT takeaway_id AS id, takeaway_text AS text, sort_order AS \"sortOrder\" FROM takeaways WHERE episode_id = $1 ORDER BY sort_order, takeaway_id", [episodeId]);
  res.json({ success: true, data: { summary: summary.rows[0] || null, takeaways: takeaways.rows } });
});

router.put("/episodes/:episodeId/summary", async function (req, res) {
  const episodeId = positiveId(req.params.episodeId);
  const summary = text(req.body.summaryText, 50000, true);
  const readTime = req.body.readTimeMinutes == null ? 5 : Number(req.body.readTimeMinutes);
  if (!episodeId || !summary || !Number.isInteger(readTime) || readTime < 1 || readTime > 120) return res.status(400).json({ success: false, error: "Enter a summary and a read time between 1 and 120 minutes." });
  const exists = await pool.query("SELECT episode_id FROM episodes WHERE episode_id = $1", [episodeId]);
  if (!exists.rowCount) return res.status(404).json({ success: false, error: "Episode not found." });
  const result = await pool.query("INSERT INTO summaries (episode_id, summary_text, read_time_minutes) VALUES ($1, $2, $3) ON CONFLICT (episode_id) DO UPDATE SET summary_text = EXCLUDED.summary_text, read_time_minutes = EXCLUDED.read_time_minutes RETURNING summary_id AS id, episode_id AS \"episodeId\", summary_text AS text, read_time_minutes AS \"readTimeMinutes\"", [episodeId, summary, readTime]);
  res.json({ success: true, data: result.rows[0] });
});

router.delete("/episodes/:episodeId/summary", async function (req, res) {
  const episodeId = positiveId(req.params.episodeId);
  if (!episodeId) return res.status(400).json({ success: false, error: "Episode ID must be a positive number." });
  const result = await pool.query("DELETE FROM summaries WHERE episode_id = $1", [episodeId]);
  if (!result.rowCount) return res.status(404).json({ success: false, error: "Summary not found." });
  res.json({ success: true, message: "Summary deleted." });
});

router.put("/episodes/:episodeId/takeaways", async function (req, res) {
  const episodeId = positiveId(req.params.episodeId);
  const entries = req.body.takeaways;
  if (!episodeId || !Array.isArray(entries) || entries.length > 30) return res.status(400).json({ success: false, error: "Provide a valid episode ID and up to 30 takeaways." });
  const values = entries.map(function (item) { return text(item, 300, true); });
  if (values.some(function (item) { return item === null; })) return res.status(400).json({ success: false, error: "Each takeaway must contain 1 to 300 characters." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const exists = await client.query("SELECT episode_id FROM episodes WHERE episode_id = $1", [episodeId]);
    if (!exists.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ success: false, error: "Episode not found." });
    }
    await client.query("DELETE FROM takeaways WHERE episode_id = $1", [episodeId]);
    for (let index = 0; index < values.length; index += 1) {
      await client.query("INSERT INTO takeaways (episode_id, takeaway_text, sort_order) VALUES ($1, $2, $3)", [episodeId, values[index], index + 1]);
    }
    await client.query("COMMIT");
    res.json({ success: true, data: values.map(function (value, index) { return { text: value, sortOrder: index + 1 }; }) });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
});

module.exports = router;
