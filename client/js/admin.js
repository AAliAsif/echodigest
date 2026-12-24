document.addEventListener("DOMContentLoaded", async function () {
  const status = document.getElementById("admin-status");
  const workspace = document.getElementById("admin-workspace");
  if (!status || !workspace) return;

  let categories = [];
  let podcasts = [];
  let episodes = [];

  async function request(path, options) {
    const response = await fetch(path, options || {});
    const result = await response.json().catch(function () { return {}; });
    if (!response.ok || !result.success) throw new Error(result.error || "The server could not complete the request.");
    return result;
  }

  function say(message, isError) {
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
  }

  function option(select, value, label) {
    const item = document.createElement("option");
    item.value = value;
    item.textContent = label;
    select.append(item);
  }

  function fillSelect(select, records, valueKey, labelKey, prompt) {
    const selected = select.value;
    select.replaceChildren();
    option(select, "", prompt);
    records.forEach(function (record) { option(select, record[valueKey], record[labelKey]); });
    if (records.some(function (record) { return String(record[valueKey]) === selected; })) select.value = selected;
  }

  function addLine(parent, record, title, subtitle, editAction, deleteAction) {
    const row = document.createElement("article");
    row.className = "admin-item";
    const details = document.createElement("div");
    details.className = "admin-item-details";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const description = document.createElement("p");
    description.textContent = subtitle;
    details.append(heading, description);
    const actions = document.createElement("div");
    actions.className = "admin-item-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "text-link";
    edit.textContent = "Edit";
    edit.addEventListener("click", function () { editAction(record); });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-link admin-delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", function () { deleteAction(record); });
    actions.append(edit, remove);
    row.append(details, actions);
    parent.append(row);
  }

  function renderLists() {
    const categoryList = document.getElementById("category-list");
    const podcastList = document.getElementById("podcast-list");
    const episodeList = document.getElementById("episode-list");
    categoryList.replaceChildren();
    podcastList.replaceChildren();
    episodeList.replaceChildren();

    categories.forEach(function (category) {
      addLine(categoryList, category, category.name, (category.description || "No description") + " · " + (category.isPublished ? "Published" : "Hidden"), function (item) {
        const form = document.getElementById("category-form");
        form.elements.id.value = item.id;
        form.elements.name.value = item.name;
        form.elements.description.value = item.description || "";
        form.elements.isPublished.checked = item.isPublished;
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      }, async function (item) {
        if (!window.confirm("Delete category “" + item.name + "”? Categories with podcasts cannot be deleted.")) return;
        await mutate("/api/admin/categories/" + encodeURIComponent(item.id), "DELETE", null, "Category deleted.");
      });
    });
    if (!categories.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "No categories yet. Use the form above to add the first one.";
      categoryList.append(empty);
    }

    podcasts.forEach(function (podcast) {
      addLine(podcastList, podcast, podcast.title, podcast.category + " · " + podcast.hostName + " · " + (podcast.isPublished ? "Published" : "Hidden"), function (item) {
        const form = document.getElementById("podcast-form");
        form.elements.id.value = item.id;
        form.elements.categoryId.value = item.categoryId;
        form.elements.title.value = item.title;
        form.elements.hostName.value = item.hostName;
        form.elements.description.value = item.description || "";
        form.elements.coverImageUrl.value = item.coverImageUrl || "";
        form.elements.isPublished.checked = item.isPublished;
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      }, async function (item) {
        if (!window.confirm("Delete podcast “" + item.title + "”? Podcasts with episodes cannot be deleted.")) return;
        await mutate("/api/admin/podcasts/" + encodeURIComponent(item.id), "DELETE", null, "Podcast deleted.");
      });
    });
    if (!podcasts.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "No podcasts yet. Add a podcast after creating a category.";
      podcastList.append(empty);
    }

    episodes.forEach(function (episode) {
      addLine(episodeList, episode, episode.title, episode.podcast + " · " + (episode.isPublished ? "Published" : "Hidden"), function (item) {
        const form = document.getElementById("episode-form");
        form.elements.id.value = item.id;
        form.elements.podcastId.value = item.podcastId;
        form.elements.title.value = item.title;
        form.elements.episodeNumber.value = item.episodeNumber || "";
        form.elements.durationMinutes.value = item.durationMinutes || "";
        form.elements.publishedDate.value = item.publishedDate ? String(item.publishedDate).slice(0, 10) : "";
        form.elements.isPublished.checked = item.isPublished;
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      }, async function (item) {
        if (!window.confirm("Delete episode “" + item.title + "”? Saved episodes must be unpublished instead.")) return;
        await mutate("/api/admin/episodes/" + encodeURIComponent(item.id), "DELETE", null, "Episode deleted.");
      });
    });
    if (!episodes.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = "No episodes yet. Add an episode to a podcast.";
      episodeList.append(empty);
    }
  }

  async function loadAll() {
    const [categoryResult, podcastResult, episodeResult] = await Promise.all([
      request("/api/admin/categories"),
      request("/api/admin/podcasts"),
      request("/api/admin/episodes")
    ]);
    categories = categoryResult.data;
    podcasts = podcastResult.data;
    episodes = episodeResult.data;
    fillSelect(document.querySelector("#podcast-form [name=categoryId]"), categories, "id", "name", "Choose a category");
    fillSelect(document.querySelector("#episode-form [name=podcastId]"), podcasts, "id", "title", "Choose a podcast");
    fillSelect(document.getElementById("content-episode"), episodes, "id", "title", "Choose an episode");
    renderLists();
  }

  async function mutate(path, method, body, successMessage) {
    try {
      const options = { method: method };
      if (body !== null) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
      }
      await request(path, options);
      await loadAll();
      say(successMessage, false);
      return true;
    } catch (error) {
      say(error.message, true);
      return false;
    }
  }

  function formPayload(form) {
    const values = Object.fromEntries(new FormData(form).entries());
    values.isPublished = form.elements.isPublished.checked;
    for (const key of ["categoryId", "podcastId", "episodeNumber", "durationMinutes"]) {
      if (values[key] !== undefined && values[key] !== "") values[key] = Number(values[key]);
      else if (values[key] === "") values[key] = null;
    }
    return values;
  }

  async function connectForm(form, endpoint, successMessage) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const values = formPayload(form);
      const id = values.id;
      delete values.id;
      const path = endpoint + (id ? "/" + encodeURIComponent(id) : "");
      const success = await mutate(path, id ? "PUT" : "POST", values, successMessage);
      if (success) form.reset();
    });
    form.addEventListener("reset", function () {
      window.setTimeout(function () { form.elements.id.value = ""; }, 0);
    });
  }

  document.querySelectorAll(".admin-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".admin-tab").forEach(function (item) {
        const selected = item === tab;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-selected", String(selected));
      });
      document.querySelectorAll(".admin-panel").forEach(function (panel) { panel.hidden = panel.id !== tab.dataset.panel; });
    });
  });

  document.getElementById("content-episode").addEventListener("change", async function (event) {
    const id = event.target.value;
    document.getElementById("summary-text").value = "";
    document.getElementById("summary-read-time").value = "5";
    document.getElementById("takeaway-texts").value = "";
    if (!id) return;
    try {
      const result = await request("/api/admin/episodes/" + encodeURIComponent(id) + "/content");
      if (result.data.summary) {
        document.getElementById("summary-text").value = result.data.summary.text;
        document.getElementById("summary-read-time").value = result.data.summary.readTimeMinutes || 5;
      }
      document.getElementById("takeaway-texts").value = result.data.takeaways.map(function (item) { return item.text; }).join("\n");
      say("Episode content loaded.", false);
    } catch (error) { say(error.message, true); }
  });

  document.getElementById("save-summary").addEventListener("click", async function () {
    const episodeId = document.getElementById("content-episode").value;
    if (!episodeId) return say("Choose an episode first.", true);
    const result = await mutate("/api/admin/episodes/" + encodeURIComponent(episodeId) + "/summary", "PUT", {
      summaryText: document.getElementById("summary-text").value,
      readTimeMinutes: Number(document.getElementById("summary-read-time").value)
    }, "Summary saved to PostgreSQL.");
    if (result) document.getElementById("content-episode").dispatchEvent(new Event("change"));
  });

  document.getElementById("save-takeaways").addEventListener("click", async function () {
    const episodeId = document.getElementById("content-episode").value;
    if (!episodeId) return say("Choose an episode first.", true);
    const takeaways = document.getElementById("takeaway-texts").value.split(/\r?\n/).map(function (item) { return item.trim(); }).filter(Boolean);
    const result = await mutate("/api/admin/episodes/" + encodeURIComponent(episodeId) + "/takeaways", "PUT", { takeaways: takeaways }, "Takeaways saved to PostgreSQL.");
    if (result) document.getElementById("content-episode").dispatchEvent(new Event("change"));
  });

  document.getElementById("admin-logout").addEventListener("click", async function () {
    try {
      await request("/api/auth/logout", { method: "POST" });
      window.location.href = "index.html";
    } catch (error) { say(error.message, true); }
  });

  connectForm(document.getElementById("category-form"), "/api/admin/categories", "Category saved.");
  connectForm(document.getElementById("podcast-form"), "/api/admin/podcasts", "Podcast saved.");
  connectForm(document.getElementById("episode-form"), "/api/admin/episodes", "Episode saved.");

  try {
    const account = await request("/api/auth/me");
    if (!account.user) {
      say("Log in with an administrator account to manage content.", true);
      const link = document.createElement("a");
      link.className = "text-link";
      link.href = "login.html?next=admin.html";
      link.textContent = "Log in";
      status.append(" ", link);
      return;
    }
    if (account.user.role !== "admin") {
      say("Your account does not have administrator access. Ask the project administrator to grant the admin role in PostgreSQL.", true);
      return;
    }
    await loadAll();
    workspace.hidden = false;
    say("Signed in as " + account.user.fullName + ". Changes are saved directly to PostgreSQL.", false);
  } catch (error) { say(error.message, true); }
});
