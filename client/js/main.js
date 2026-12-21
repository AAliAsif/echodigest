// ==========================================================
// EchoDigest - main.js
// Module 1: only a small check that JavaScript is loading.
// Later modules add navigation, explore, details, API calls.
// ==========================================================

// Wait until the whole HTML page is loaded before touching it
document.addEventListener("DOMContentLoaded", function () {
  const statusBox = document.getElementById("js-status");

  // This element exists only on the temporary setup page,
  // so we check that it is really there first.
  if (statusBox) {
    statusBox.textContent = "JavaScript is working";
    statusBox.className = "status status-ok";
  }

  console.log("EchoDigest: main.js loaded (Module 1)");
});
