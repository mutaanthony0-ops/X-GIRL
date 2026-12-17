// X GIRL — OWNER LOGIN

const form = document.getElementById("ownerLoginForm");
const email = document.getElementById("ownerEmail");
const password = document.getElementById("ownerPassword");
const button = document.getElementById("loginButton");
const message = document.getElementById("message");
const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");

function showError(error) {
  console.error("X GIRL login error:", error);

  message.textContent =
    "LOGIN ERROR: " +
    (error?.code || error?.message || "Unknown error");
}

if (!form || !email || !password || !button || !message) {
  console.error("Login form elements are missing.");
} else {

  let busy = false;

  message.textContent = "Login system ready. Enter your details.";

  form.addEventListener("submit", async function(event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (busy) return;

    busy = true;
    button.disabled = true;
    button.textContent = "SIGNING IN...";
    message.textContent = "Connecting to Firebase...";

    try {
      const emailValue = email.value.trim();
      const passwordValue = password.value;

      if (!emailValue || !passwordValue) {
        throw new Error("Enter your email and password.");
      }

      const authModule = await import("./auth.js");
      const ownerModule = await import("./owner.js");

      const result = await authModule.loginUser(
        emailValue,
        passwordValue
      );

      if (!result || !result.user) {
        throw new Error("Firebase did not return a signed-in account.");
      }

      if (!ownerModule.isOwner(result.user)) {
        await authModule.logoutUser();
        throw new Error("This account does not have owner permission.");
      }

      password.value = "";

      message.textContent = "Login successful.";

      loginPanel.style.display = "none";
      dashboard.style.display = "block";

      const content = document.getElementById("adminContent");

      if (content) {
        content.innerHTML =
          "<p>Welcome. Select an administration section.</p>";
      }

    } catch (error) {
      showError(error);

      loginPanel.style.display = "block";
      dashboard.style.display = "none";

    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = "LOGIN";
    }

  }, true);
}
