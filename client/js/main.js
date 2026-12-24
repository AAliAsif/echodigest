// ==========================================================
// EchoDigest - main.js
// Module 2: responsive navigation and footer year.
// ==========================================================

// Wait until the whole HTML page is loaded before touching it
document.addEventListener("DOMContentLoaded", function () {
  // Accessible mobile navigation and footer date.
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.getElementById("main-nav");
  const year = document.getElementById("current-year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // The script can be shared with later pages that omit a menu.
  if (!menuButton || !navigation) {
    return;
  }

  document.documentElement.classList.add("js-enabled");

  function setMenu(open) {
    navigation.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  }

  menuButton.addEventListener("click", function () {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    setMenu(!isOpen);
  });

  navigation.querySelectorAll("a, button").forEach(function (link) {
    link.addEventListener("click", function () {
      setMenu(false);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuButton.focus();
    }
  });

  const desktop = window.matchMedia("(min-width: 761px)");
  desktop.addEventListener("change", function () {
    if (desktop.matches) {
      setMenu(false);
    }
  });
});

// Show the admin shortcut only to accounts whose session contains the admin role.
document.addEventListener("DOMContentLoaded", async function () {
  const navigation = document.getElementById("main-nav");
  if (!navigation || navigation.querySelector('a[href="admin.html"]')) return;
  try {
    const response = await fetch("/api/auth/me");
    const result = await response.json();
    if (!response.ok || !result.success || !result.user || result.user.role !== "admin") return;
    const link = document.createElement("a");
    link.href = "admin.html";
    link.textContent = "Admin";
    navigation.append(link);
  } catch (error) {
    // Public navigation remains usable when the account endpoint is unavailable.
  }
});

// Load homepage content from PostgreSQL-backed Express APIs.
document.addEventListener("DOMContentLoaded", function () {
  const categoryGrid = document.getElementById("home-category-grid");
  const episodeGrid = document.getElementById("home-episode-grid");
  if (!categoryGrid && !episodeGrid) return;

  function addText(parent, tagName, className, value) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value == null ? "" : String(value);
    parent.append(element);
    return element;
  }

  async function getData(path) {
    const response = await fetch(path);
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "The server could not load this content.");
    return result.data;
  }

  async function loadCategories() {
    const grid = document.getElementById("home-category-grid");
    const error = document.getElementById("home-category-error");
    if (!grid) return;
    error.hidden = true;
    grid.replaceChildren(addText(document.createElement("div"), "p", "home-loading", "Loading categories…"));
    try {
      const categories = await getData("/api/categories");
      grid.replaceChildren();
      if (categories.length === 0) {
        addText(grid, "p", "home-loading", "No categories are available yet.");
        return;
      }
      categories.forEach(function (category) {
        const card = document.createElement("a");
        card.className = "category-card";
        card.href = "explore.html?category=" + encodeURIComponent(category.name);
        card.setAttribute("aria-label", "Explore " + category.name + " episodes");
        addText(card, "span", "category-icon", "•").setAttribute("aria-hidden", "true");
        const copy = document.createElement("div");
        addText(copy, "h3", "", category.name);
        addText(copy, "p", "", category.description || "Explore episodes in this category.");
        card.append(copy);
        grid.append(card);
      });
    } catch (requestError) {
      grid.replaceChildren();
      error.hidden = false;
    }
  }

  function renderEpisodeCard(grid, episode) {
    const card = document.createElement("a");
    card.className = "episode-card episode-card-link";
    card.href = "podcast.html?id=" + encodeURIComponent(episode.id);
    card.setAttribute("aria-label", "Read episode summary: " + episode.title);
    const slug = /^[a-z0-9-]+$/.test(episode.style || "") ? episode.style : "default";
    const cover = document.createElement("div");
    cover.className = "cover cover-" + slug;
    if (episode.coverImageUrl) {
      try {
        const imageUrl = new URL(episode.coverImageUrl);
        if (imageUrl.protocol === "https:" || imageUrl.protocol === "http:") {
          const image = document.createElement("img");
          image.className = "cover-image";
          image.src = imageUrl.href;
          image.alt = episode.show ? episode.show + " cover" : "Podcast cover";
          image.loading = "lazy";
          image.addEventListener("error", function () { image.remove(); }, { once: true });
          cover.append(image);
        }
      } catch (error) { /* Keep the generated category cover when the URL is invalid. */ }
    }
    addText(cover, "p", "", episode.show || "EchoDigest episode");
    addText(cover, "strong", "", episode.category || "Podcast");
    addText(cover, "span", "", "•").setAttribute("aria-hidden", "true");
    const content = document.createElement("div");
    content.className = "episode-content";
    addText(content, "p", "episode-topic", episode.category || "Podcast");
    addText(content, "h3", "", episode.title);
    addText(content, "p", "", episode.description || "Read the episode summary and key takeaways.");
    const meta = document.createElement("div");
    meta.className = "episode-meta";
    addText(meta, "span", "", (episode.duration || "?") + " min episode");
    addText(meta, "strong", "", (episode.readTime || 5) + " min read");
    content.append(meta);
    card.append(cover, content);
    grid.append(card);
  }

  async function loadEpisodes() {
    const grid = document.getElementById("home-episode-grid");
    const error = document.getElementById("home-episode-error");
    const empty = document.getElementById("home-episode-empty");
    if (!grid) return;
    error.hidden = true;
    empty.hidden = true;
    grid.replaceChildren(addText(document.createElement("div"), "p", "home-loading", "Loading episodes…"));
    try {
      const episodes = await getData("/api/podcasts");
      grid.replaceChildren();
      episodes.slice(0, 3).forEach(function (episode) { renderEpisodeCard(grid, episode); });
      empty.hidden = episodes.length !== 0;
      const featured = episodes[0];
      if (featured) await loadFeaturedEpisode(featured);
      else clearFeaturedEpisode("No featured episode is available yet.");
    } catch (requestError) {
      grid.replaceChildren();
      error.hidden = false;
      clearFeaturedEpisode("The episode preview could not be loaded.");
    }
  }

  function clearFeaturedEpisode(message) {
    const summary = document.getElementById("home-featured-summary");
    if (summary) summary.textContent = message;
    const list = document.getElementById("home-featured-takeaways");
    if (list) list.replaceChildren();
  }

  async function loadFeaturedEpisode(episode) {
    const show = document.getElementById("home-featured-show");
    const title = document.getElementById("home-featured-title");
    const duration = document.getElementById("home-featured-duration");
    const readTime = document.getElementById("home-featured-readtime");
    const summary = document.getElementById("home-featured-summary");
    const list = document.getElementById("home-featured-takeaways");
    const link = document.getElementById("home-featured-link");
    if (!summary || !list) return;
    show.textContent = episode.show || episode.category || "Featured episode";
    title.textContent = episode.title;
    duration.textContent = (episode.duration || "?") + " min";
    readTime.textContent = (episode.readTime || 5) + " min read";
    link.href = "podcast.html?id=" + encodeURIComponent(episode.id);
    summary.textContent = "Loading the saved episode summary…";
    list.replaceChildren();
    try {
      const detail = await getData("/api/episodes/" + encodeURIComponent(episode.id));
      summary.textContent = detail.summary || "No summary has been added for this episode yet.";
      (detail.takeaways || []).slice(0, 3).forEach(function (takeaway) { addText(list, "li", "", takeaway); });
    } catch (requestError) {
      summary.textContent = "The saved summary could not be loaded.";
    }
  }

  document.getElementById("home-category-retry")?.addEventListener("click", loadCategories);
  document.getElementById("home-episode-retry")?.addEventListener("click", loadEpisodes);
  loadCategories();
  loadEpisodes();
});
