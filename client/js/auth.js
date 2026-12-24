document.addEventListener("DOMContentLoaded", function () {
  const form = document.querySelector(".account-form");
  if (!form) return;
  const message = document.getElementById("form-message");
  const isRegister = form.id === "register-form";

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    message.textContent = "Working…";
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Account request failed.");
      const next = new URLSearchParams(window.location.search).get("next");
      const safeNext = next && /^(index|explore|podcast|library|admin)\.html(\?.*)?$/.test(next) ? next : "library.html";
      window.location.href = safeNext;
    } catch (error) {
      message.textContent = error.message || "Could not reach the EchoDigest server.";
    }
  });
});
