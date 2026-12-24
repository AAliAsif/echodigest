const express = require("express");
const dns = require("dns").promises;
const net = require("net");
function isPublicAddress(address) {
  if (net.isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
  }
  if (net.isIP(address) === 6) {
    const value = address.toLowerCase();
    return !(value === "::" || value === "::1" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe8") || value.startsWith("fe9") || value.startsWith("fea") || value.startsWith("feb") || value.startsWith("::ffff:127.") || value.startsWith("::ffff:10.") || value.startsWith("::ffff:192.168."));
  }
  return false;
}
const router = express.Router();
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm", "audio/aac", "audio/flac"]);
const PROMPT = "Summarize this podcast in the same language as the speakers. Give an episode overview, 5-8 key takeaways, and 4-8 topics with approximate timestamps. Be accurate and do not invent details.";

async function fetchGeminiWithRetry(url, options) {
  let response;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await fetch(url, options);
    if (response.ok || ![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) return response;
    await response.body?.cancel();
    const waitMs = Math.min(1000 * (2 ** attempt), 4000);
    await new Promise(resolve => setTimeout(resolve, waitMs));
  }
  return response;
}
async function summarizeYouTube(url) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) { const error = new Error("Add GEMINI_API_KEY to server/.env and restart the server."); error.status = 503; error.expose = true; throw error; }
  const response = await fetchGeminiWithRetry("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=" + encodeURIComponent(key), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ file_data: { file_uri: url, mime_type: "video/*" } }, { text: PROMPT }] }] })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.error?.message || "Gemini could not read this YouTube video. Try uploading its audio instead."); error.status = 502; error.expose = true; throw error; }
  const summary = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n").trim();
  if (!summary) { const error = new Error("No summary was returned for that video."); error.status = 502; error.expose = true; throw error; }
  return summary;
}

function isYouTubeHost(host) {
  return host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be";
}
async function generateSummary(buffer, mimeType) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) { const error = new Error("Add GEMINI_API_KEY to server/.env and restart the server."); error.status = 503; error.expose = true; throw error; }
  const response = await fetchGeminiWithRetry("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(key), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: mimeType, data: buffer.toString("base64") } }, { text: PROMPT }] }] })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.error?.message || "Gemini could not summarize this audio."); error.status = 502; error.expose = true; throw error; }
  const summary = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n").trim();
  if (!summary) { const error = new Error("No summary was returned. Try another audio file."); error.status = 502; error.expose = true; throw error; }
  return summary;
}

router.post("/upload", express.raw({ type: "*/*", limit: MAX_AUDIO_BYTES }), async function (req, res, next) {
  try {
    const mimeType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(mimeType)) return res.status(400).json({ success: false, error: "Choose MP3, M4A, WAV, OGG, WebM, AAC, or FLAC audio." });
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ success: false, error: "Choose an audio file first." });
    res.json({ success: true, summary: await generateSummary(req.body, mimeType) });
  } catch (error) { next(error); }
});

router.post("/link", async function (req, res, next) {
  try {
    let url;
    try { url = new URL(String(req.body?.url || "")); } catch { return res.status(400).json({ success: false, error: "Enter a valid direct audio URL." }); }
    if (url.protocol !== "https:" || url.username || url.password) return res.status(400).json({ success: false, error: "Use a public HTTPS link to an audio file." });
    if (isYouTubeHost(url.hostname.toLowerCase())) {
      const validVideo = (url.hostname.toLowerCase() === "youtu.be" && url.pathname.length > 1) || (url.hostname.toLowerCase().endsWith("youtube.com") && ((url.pathname === "/watch" && url.searchParams.has("v")) || /^\/(shorts|embed)\/[^/]+/.test(url.pathname)));
      if (!validVideo) return res.status(400).json({ success: false, error: "Paste a valid YouTube video URL." });
      return res.json({ success: true, summary: await summarizeYouTube(url.href) });
    }
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || net.isIP(host)) return res.status(400).json({ success: false, error: "Use a public audio host." });
    const addresses = await dns.lookup(host, { all: true });
    if (!addresses.length || addresses.some(item => !isPublicAddress(item.address))) return res.status(400).json({ success: false, error: "Use a public audio host." });
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) });
    if (!response.ok) return res.status(400).json({ success: false, error: "Could not download audio. Use a direct public audio-file link." });
    const mimeType = String(response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(mimeType)) return res.status(400).json({ success: false, error: "That link must directly return an MP3, M4A, WAV, OGG, WebM, AAC, or FLAC audio file." });
    const declaredSize = Number(response.headers.get("content-length") || 0);
    if (declaredSize > MAX_AUDIO_BYTES) return res.status(413).json({ success: false, error: "Audio must be 20 MB or smaller for this version." });
    const chunks = []; let size = 0;
    for await (const chunk of response.body) { size += chunk.length; if (size > MAX_AUDIO_BYTES) return res.status(413).json({ success: false, error: "Audio must be 20 MB or smaller for this version." }); chunks.push(chunk); }
    res.json({ success: true, summary: await generateSummary(Buffer.concat(chunks), mimeType) });
  } catch (error) { next(error); }
});

module.exports = router;
