document.addEventListener("DOMContentLoaded", function () {
  const tabs = Array.from(document.querySelectorAll("[data-pane]"));
  const forms = [document.getElementById("upload-form"), document.getElementById("link-form")];
  const status = document.getElementById("summary-status");
  const output = document.getElementById("summary-output");
  const savePanel = document.getElementById("save-summary-panel");
  const saveButton = document.getElementById("save-summary-button");
  const saveStatus = document.getElementById("save-summary-status");
  const titleInput = document.getElementById("summary-title");
  let generatedSummary = "";
  let generatedSource = "";
  tabs.forEach(function (tab) { tab.addEventListener("click", function () { tabs.forEach(item => item.classList.toggle("active", item === tab)); forms.forEach(form => { form.hidden = form.id !== tab.dataset.pane.replace("-pane", "-form"); }); }); });
  async function renderResponse(response, title, source) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.error || "Summary request failed.");
    generatedSummary = data.summary; generatedSource = source || ""; titleInput.value = title || "Generated podcast summary"; saveStatus.textContent = "";
    output.textContent = generatedSummary; output.hidden = false; savePanel.hidden = false; status.textContent = "Summary ready. Save it to your library when you are logged in.";
  }
  forms[0].addEventListener("submit", async function (event) {
    event.preventDefault(); const file = document.getElementById("audio-file").files[0]; if (!file) return;
    if (file.size > 20 * 1024 * 1024) { status.textContent = "Please use an audio file up to 20 MB."; return; }
    const mimeType = file.type || ({mp3:"audio/mpeg",m4a:"audio/mp4",wav:"audio/wav",ogg:"audio/ogg",webm:"audio/webm",aac:"audio/aac",flac:"audio/flac"}[file.name.split(".").pop().toLowerCase()] || "");
    status.textContent = "Uploading and summarizing. This can take a minute…"; output.hidden = true; savePanel.hidden = true;
    try { await renderResponse(await fetch("/api/summarize/upload", { method:"POST", headers:{"Content-Type":mimeType}, body:file }), file.name.replace(/\.[^.]+$/, ""), ""); } catch (error) { status.textContent = error.message; }
  });
  forms[1].addEventListener("submit", async function (event) {
    event.preventDefault(); const url = document.getElementById("audio-url").value.trim(); status.textContent = "Fetching audio and summarizing. This can take a minute…"; output.hidden = true; savePanel.hidden = true;
    try {
      const parsed = new URL(url); let title = parsed.hostname.replace(/^www\./, "") + (parsed.pathname !== "/" ? " — " + decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "") : "");
      if (/youtube\.com|youtu\.be/.test(parsed.hostname)) title = "YouTube video summary";
      await renderResponse(await fetch("/api/summarize/link", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({url}) }), title, url);
    } catch (error) { status.textContent = error.message; }
  });
  saveButton.addEventListener("click", async function () {
    const title = titleInput.value.trim(); if (!title) { saveStatus.textContent = "Enter a title first."; return; }
    saveButton.disabled = true; saveStatus.textContent = "Saving to PostgreSQL…";
    try {
      const response = await fetch("/api/saved-summaries", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ title, sourceUrl:generatedSource, summary:generatedSummary }) });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) throw new Error("Please log in first, then return here to save this summary.");
      if (!response.ok || !data.success) throw new Error(data.error || "Could not save this summary.");
      saveStatus.textContent = "Saved to My Library.";
    } catch (error) { saveStatus.textContent = error.message; } finally { saveButton.disabled = false; }
  });
});

