
import { loginUser, logoutUser } from "./auth.js";
import { isOwner } from "./owner.js";

const form = document.getElementById("ownerLoginForm");
const email = document.getElementById("ownerEmail");
const password = document.getElementById("ownerPassword");
const button = document.getElementById("loginButton");
const message = document.getElementById("message");
const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");

if (!form || !email || !password || !button || !message) {
  throw new Error("Login elements could not be found in admin.html.");
}

let busy = false;

async function handleLogin(event) {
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

    const result = await loginUser(emailValue, passwordValue);

    if (!result || !result.user) {
      throw new Error("Firebase did not return a signed-in account.");
    }

    if (!isOwner(result.user)) {
      await logoutUser();
      throw new Error("This account does not have owner permission.");
    }

    password.value = "";
    message.textContent = "Login successful.";

    loginPanel.style.display = "none";
    dashboard.style.display = "block";

    const content = document.getElementById("adminContent");
    if (content) {
      content.textContent =
        "Welcome. Select an administration section.";
    }

  } catch (error) {
    console.error("Login failed:", error);

    message.textContent =
      "LOGIN FAILED: " +
      (error.code || error.message || "Unknown error");

    loginPanel.style.display = "block";
    dashboard.style.display = "none";

  } finally {
    busy = false;
    button.disabled = false;
    button.textContent = "LOGIN";
  }
}

// Capture the form submission before the dashboard script.
form.addEventListener("submit", handleLogin, true);

message.textContent = "Enter your owner account details.";
