// X GIRL — LOGIN INFORMATION RECEIVER

import { loginUser, logoutUser } from "./auth.js";
import { isOwner } from "./owner.js";

const form = document.getElementById("ownerLoginForm");
const emailField = document.getElementById("ownerEmail");
const passwordField = document.getElementById("ownerPassword");
const loginButton = document.getElementById("loginButton");
const message = document.getElementById("message");

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");

// Hold information in browser memory only.
let heldEmail = "";
let heldPassword = "";
let processing = false;

// Receive values whenever the user types.
emailField.addEventListener("input", function() {
  heldEmail = emailField.value;
});

passwordField.addEventListener("input", function() {
  heldPassword = passwordField.value;
});

// Also capture browser autofill values when fields change.
emailField.addEventListener("change", function() {
  heldEmail = emailField.value;
});

passwordField.addEventListener("change", function() {
  heldPassword = passwordField.value;
});

// Receive and hold the information before sending.
form.addEventListener("submit", async function(event) {
  event.preventDefault();
  event.stopImmediatePropagation();

  if (processing) return;

  heldEmail = emailField.value.trim();
  heldPassword = passwordField.value;

  if (!heldEmail || !heldPassword) {
    message.textContent = "Enter your email and password.";
    return;
  }

  processing = true;
  loginButton.disabled = true;
  loginButton.textContent = "VERIFYING...";

  message.textContent = "Login information received. Connecting to Firebase...";

  try {
    // Send the held information to Firebase.
    const result = await loginUser(
      heldEmail,
      heldPassword
    );

    if (!result || !result.user) {
      throw new Error("Firebase did not confirm login.");
    }

    if (!isOwner(result.user)) {
      await logoutUser();
      throw new Error("This account is not authorized as owner.");
    }

    message.textContent = "Owner login successful.";

    loginPanel.style.display = "none";
    dashboard.style.display = "block";

    // Clear password only after successful owner verification.
    heldPassword = "";
    passwordField.value = "";

  } catch (error) {
    // Keep the information in the browser after failure.
    emailField.value = heldEmail;
    passwordField.value = heldPassword;

    loginPanel.style.display = "block";
    dashboard.style.display = "none";

    message.textContent =
      "Login failed: " +
      (error.code || error.message || "Unknown error");

  } finally {
    processing = false;
    loginButton.disabled = false;
    loginButton.textContent = "LOGIN";
  }

}, true);

message.textContent = "Login receiver ready. Enter your details.";
loginPanel.style.display = "block";
dashboard.style.display = "none";
