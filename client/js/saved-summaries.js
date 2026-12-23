document.addEventListener("DOMContentLoaded", async function () {
  const items = document.getElementById("library-items");
  const message = document.getElementById("library-message");
  try {
    const response = await fetch("/api/saved-summaries");
    if (response.status === 401) return;
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "Could not load generated summaries.");
    result.data.forEach(function (saved) {
      const card = document.createElement("article");
      card.className = "episode-card saved-summary-card";
      const cover = document.createElement("div"); cover.className = "cover cover-technology";
      const coverTitle = document.createElement("strong"); coverTitle.textContent = "Generated summary"; cover.append(coverTitle);
      const content = document.createElement("div"); content.className = "episode-content";
      const label = document.createElement("p"); label.className = "episode-topic"; label.textContent = "YOUR SAVED SUMMARY";
      const title = document.createElement("h2"); title.textContent = saved.title;
      const body = document.createElement("p"); body.textContent = saved.summaryText;
      body.style.whiteSpace = "pre-wrap";
      const actions = document.createElement("div"); actions.className = "library-card-actions";
      if (saved.sourceUrl) {
        const source = document.createElement("a"); source.className = "text-link"; source.href = saved.sourceUrl; source.target = "_blank"; source.rel = "noopener noreferrer"; source.textContent = "Open source"; actions.append(source);
      }
      const remove = document.createElement("button"); remove.className = "clear-filters"; remove.type = "button"; remove.textContent = "Remove";
      remove.addEventListener("click", async function () {
        remove.disabled = true;
        const removeResponse = await fetch("/api/saved-summaries/" + encodeURIComponent(saved.id), { method: "DELETE" });
        if (!removeResponse.ok) { remove.disabled = false; message.textContent = "Could not remove that summary. Please try again."; return; }
        card.remove(); message.textContent = "Generated summary removed from your library.";
      });
      actions.append(remove); content.append(label, title, body, actions); card.append(cover, content); items.append(card);
    });
    if (result.count && /Your library is empty/.test(message.textContent)) message.textContent = result.count + (result.count === 1 ? " generated summary saved" : " generated summaries saved");
    else if (result.count) message.textContent += " · " + result.count + (result.count === 1 ? " generated summary" : " generated summaries");
  } catch (error) { message.textContent = error.message || "Could not load generated summaries."; }
});
