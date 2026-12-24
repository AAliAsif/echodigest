document.addEventListener("DOMContentLoaded", async function () {
  const detail = document.getElementById("podcast-detail");
  const missingEpisode = document.getElementById("missing-episode");
  const episodeId = new URLSearchParams(window.location.search).get("id");

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  if (!episodeId) {
    detail.hidden = true;
    missingEpisode.hidden = false;
    document.title = "Episode Not Found | EchoDigest";
    return;
  }

  try {
    const response = await fetch("/api/episodes/" + encodeURIComponent(episodeId));
    const result = await response.json();
    if (response.status === 404) {
      detail.hidden = true;
      missingEpisode.hidden = false;
      document.title = "Episode Not Found | EchoDigest";
      return;
    }
    if (!response.ok || !result.success) throw new Error(result.error || "Could not load this episode.");
    const episode = result.data;
    document.title = episode.title + " | EchoDigest";

    const heading = make("header", "podcast-heading");
    if (episode.coverImageUrl) {
      try {
        const imageUrl = new URL(episode.coverImageUrl);
        if (imageUrl.protocol === "https:" || imageUrl.protocol === "http:") {
          const image = make("img", "podcast-cover");
          image.src = imageUrl.href;
          image.alt = episode.show ? episode.show + " cover" : "Podcast cover";
          image.loading = "lazy";
          image.addEventListener("error", function () { image.remove(); }, { once: true });
          heading.append(image);
        }
      } catch (error) { /* The detail page remains usable with its text if the image URL is invalid. */ }
    }
    heading.append(make("p", "episode-topic", episode.category));
    heading.append(make("h1", "", episode.title));
    heading.append(make("p", "podcast-show", episode.show));
    const meta = make("div", "episode-meta detail-meta");
    meta.append(make("span", "", (episode.duration || "?") + " minute episode"));
    meta.append(make("strong", "", (episode.readTime || 5) + " minute read"));
    heading.append(meta);
    detail.append(heading);

    const summarySection = make("article", "summary-panel");
    summarySection.setAttribute("aria-labelledby", "summary-heading");
    summarySection.append(make("h2", "", "Episode summary"));
    summarySection.firstElementChild.id = "summary-heading";
    (episode.summary || "No summary is available yet.").split(/\n\s*\n/).forEach(function (paragraph) {
      summarySection.append(make("p", "", paragraph));
    });
    detail.append(summarySection);

    const takeawaysSection = make("section", "takeaways-panel");
    takeawaysSection.setAttribute("aria-labelledby", "takeaways-heading");
    const takeawaysHeading = make("h2", "", "Key takeaways");
    takeawaysHeading.id = "takeaways-heading";
    takeawaysSection.append(takeawaysHeading);
    const list = document.createElement("ul");
    (episode.takeaways || []).forEach(function (takeaway) { list.append(make("li", "", takeaway)); });
    takeawaysSection.append(list);
    detail.append(takeawaysSection);

    const favoritePanel = make("div", "favorite-actions");
    favoritePanel.setAttribute("aria-live", "polite");
    const accountResponse = await fetch("/api/auth/me");
    const account = await accountResponse.json();
    if (account.user) {
      const saveButton = make("button", "button button-primary", "Save to my library");
      saveButton.type = "button";
      const status = make("p", "favorite-status", "");
      const favoritesResponse = await fetch("/api/favorites");
      const favorites = await favoritesResponse.json();
      let saved = favoritesResponse.ok && favorites.data.some(function (item) { return Number(item.id) === Number(episode.id); });

      async function updateFavorite() {
        saveButton.disabled = true;
        try {
          const updateResponse = await fetch(saved ? "/api/favorites/" + encodeURIComponent(episode.id) : "/api/favorites", {
            method: saved ? "DELETE" : "POST",
            headers: saved ? {} : { "Content-Type": "application/json" },
            body: saved ? undefined : JSON.stringify({ episodeId: episode.id })
          });
          const updateResult = await updateResponse.json();
          if (!updateResponse.ok) throw new Error(updateResult.error || "Could not update your library.");
          saved = !saved;
          saveButton.textContent = saved ? "Remove from my library" : "Save to my library";
          status.textContent = saved ? "Saved to your library." : "Removed from your library.";
        } catch (error) {
          status.textContent = error.message;
        } finally {
          saveButton.disabled = false;
        }
      }

      saveButton.addEventListener("click", updateFavorite);
      if (saved) saveButton.textContent = "Remove from my library";
      favoritePanel.append(saveButton, status);
    } else {
      const signIn = make("a", "button button-primary", "Log in to save this episode");
      signIn.href = "login.html?next=" + encodeURIComponent("podcast.html?id=" + episode.id);
      favoritePanel.append(signIn);
    }
    detail.append(favoritePanel);
    detail.append(make("p", "content-note", "This episode summary and its key takeaways are stored in the EchoDigest PostgreSQL catalogue."));
  } catch (error) {
    detail.replaceChildren(make("section", "missing-episode", error.message || "Could not load this episode."));
  }
});
