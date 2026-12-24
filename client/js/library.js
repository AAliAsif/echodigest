document.addEventListener("DOMContentLoaded", async function () {
  const items = document.getElementById("library-items");
  const message = document.getElementById("library-message");
  const logoutButton = document.getElementById("logout-button");
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  logoutButton.addEventListener("click", async function () {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "index.html";
  });

  try {
    const response = await fetch("/api/favorites");
    const result = await response.json();
    if (response.status === 401) {
      window.location.href = "login.html?next=library.html";
      return;
    }
    if (!response.ok || !result.success) throw new Error(result.error || "Could not load your library.");
    if (!result.data.length) {
      message.textContent = "Your library is empty. Save an episode from its detail page to see it here.";
      return;
    }
    message.textContent = result.count + (result.count === 1 ? " saved episode" : " saved episodes");
    result.data.forEach(function (episode) {
      const card = element("article", "episode-card");
      const cover = element("div", "cover cover-" + (episode.style || "business"));
      if (episode.coverImageUrl) {
        try {
          const imageUrl = new URL(episode.coverImageUrl);
          if (imageUrl.protocol === "https:" || imageUrl.protocol === "http:") {
            const image = element("img", "cover-image");
            image.src = imageUrl.href;
            image.alt = episode.show ? episode.show + " cover" : "Podcast cover";
            image.loading = "lazy";
            image.addEventListener("error", function () { image.remove(); }, { once: true });
            cover.append(image);
          }
        } catch (error) { /* Keep the generated category cover when the URL is invalid. */ }
      }
      cover.append(element("p", "", episode.show), element("strong", "", episode.category));
      const content = element("div", "episode-content");
      content.append(element("p", "episode-topic", episode.category), element("h2", "", episode.title), element("p", "", episode.description));
      const meta = element("div", "episode-meta");
      meta.append(element("span", "", (episode.duration || "?") + " min episode"), element("strong", "", (episode.readTime || 5) + " min read"));
      const actions = element("div", "library-card-actions");
      const readLink = element("a", "text-link", "Read summary");
      readLink.href = "podcast.html?id=" + encodeURIComponent(episode.id);
      const removeButton = element("button", "clear-filters", "Remove");
      removeButton.type = "button";
      removeButton.addEventListener("click", async function () {
        const removeResponse = await fetch("/api/favorites/" + encodeURIComponent(episode.id), { method: "DELETE" });
        if (!removeResponse.ok) {
          message.textContent = "Could not remove that episode. Please try again.";
          return;
        }
        card.remove();
        message.textContent = "Episode removed from your library.";
      });
      actions.append(readLink, removeButton);
      content.append(meta, actions);
      card.append(cover, content);
      items.append(card);
    });
  } catch (error) {
    message.textContent = error.message || "Could not reach the EchoDigest server.";
  }
});
