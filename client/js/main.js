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

  navigation.querySelectorAll("a").forEach(function (link) {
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
