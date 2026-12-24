document.addEventListener("DOMContentLoaded", async function () {
  const filterList = document.getElementById("category-filters");
  const results = document.getElementById("episode-results");
  const searchInput = document.getElementById("episode-search");
  const searchForm = document.getElementById("episode-search-form");
  const resultsCount = document.getElementById("results-count");
  const emptyState = document.getElementById("empty-state");
  const clearButton = document.getElementById("clear-filters");
  const emptyClearButton = document.getElementById("empty-clear");
  const errorState = document.getElementById("load-error");
  const errorMessage = document.getElementById("load-error-message");
  const retryButton = document.getElementById("retry-load");
  if (!filterList || !results) return;

  const requestedCategory = new URLSearchParams(window.location.search).get("category");
  let categories = [];
  let selectedCategory = requestedCategory || "All";
  let searchTimer;

  function showLoadError(message) {
    errorMessage.textContent = message;
    errorState.hidden = false;
    results.hidden = true;
    emptyState.hidden = true;
    resultsCount.textContent = "";
  }

  function renderFilters() {
    filterList.replaceChildren();
    ["All", ...categories.map(function (item) { return item.name; })].forEach(function (name) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip" + (name.toLowerCase() === selectedCategory.toLowerCase() ? " is-selected" : "");
      button.dataset.category = name;
      button.setAttribute("aria-pressed", String(name.toLowerCase() === selectedCategory.toLowerCase()));
      button.textContent = name;
      filterList.append(button);
    });
  }

  function addText(parent, tagName, className, value) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value || "";
    parent.append(element);
    return element;
  }

  function renderEpisodeCards(episodes) {
    results.replaceChildren();
    episodes.forEach(function (episode) {
      const card = document.createElement("a");
      card.className = "episode-card episode-card-link";
      card.href = "podcast.html?id=" + encodeURIComponent(episode.id);
      card.setAttribute("aria-label", "Read the episode summary for " + episode.title);

      const cover = document.createElement("div");
      cover.className = "cover cover-" + (episode.style || "business");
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
      addText(cover, "p", "", episode.show);
      addText(cover, "strong", "", episode.category);
      const mark = addText(cover, "span", "", "•");
      mark.setAttribute("aria-hidden", "true");

      const content = document.createElement("div");
      content.className = "episode-content";
      addText(content, "p", "episode-topic", episode.category);
      addText(content, "h3", "", episode.title);
      addText(content, "p", "", episode.description);
      const meta = document.createElement("div");
      meta.className = "episode-meta";
      addText(meta, "span", "", (episode.duration || "?") + " min episode");
      addText(meta, "strong", "", (episode.readTime || 5) + " min read");
      content.append(meta);
      card.append(cover, content);
      results.append(card);
    });
  }

  async function loadEpisodes() {
    const parameters = new URLSearchParams();
    if (searchInput.value.trim()) parameters.set("search", searchInput.value.trim());
    if (selectedCategory !== "All") parameters.set("category", selectedCategory);
    const query = parameters.toString();
    try {
      const response = await fetch("/api/podcasts" + (query ? "?" + query : ""));
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not load episodes.");
      errorState.hidden = true;
      renderEpisodeCards(result.data);
      results.hidden = result.data.length === 0;
      emptyState.hidden = result.data.length !== 0;
      resultsCount.textContent = result.count + (result.count === 1 ? " episode" : " episodes");
    } catch (error) {
      showLoadError(error.message || "Could not reach the EchoDigest server.");
    }
  }

  filterList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    selectedCategory = button.dataset.category;
    renderFilters();
    loadEpisodes();
  });
  searchInput.addEventListener("input", function () {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(loadEpisodes, 250);
  });
  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    window.clearTimeout(searchTimer);
    loadEpisodes();
  });
  function resetFilters() {
    selectedCategory = "All";
    searchInput.value = "";
    renderFilters();
    loadEpisodes();
  }
  clearButton.addEventListener("click", resetFilters);
  emptyClearButton.addEventListener("click", resetFilters);
  retryButton.addEventListener("click", loadEpisodes);

  try {
    const response = await fetch("/api/categories");
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "Could not load categories.");
    categories = result.data;
    if (selectedCategory !== "All" && !categories.some(function (item) { return item.name.toLowerCase() === selectedCategory.toLowerCase(); })) {
      selectedCategory = "All";
    } else if (selectedCategory !== "All") {
      selectedCategory = categories.find(function (item) { return item.name.toLowerCase() === selectedCategory.toLowerCase(); }).name;
    }
    renderFilters();
    await loadEpisodes();
  } catch (error) {
    showLoadError(error.message || "Could not reach the EchoDigest server.");
  }
});
