
/* =====================================
   X GIRL — OWNER LOGIN
   Correct Firebase User Verification
===================================== */

import {
  loginUser,
  logoutUser
} from "./auth.js";

import { isOwner } from "./owner.js";

const form = document.getElementById("loginForm");
const emailField = document.getElementById("email");
const passwordField = document.getElementById("password");
const button = document.getElementById("loginButton");
const message = document.getElementById("message");

let loginInProgress = false;

function showMessage(text, isError = false) {
  if (!message) return;

  message.textContent = text;
  message.style.color = isError ? "#ff7777" : "#ffffff";
}

function setLoading(loading) {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading ? "VERIFYING..." : "LOGIN";
}

if (!form || !emailField || !passwordField || !button || !message) {
  showMessage(
    "Login page setup error. Check login.html element IDs.",
    true
  );
} else {
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (loginInProgress) return;

    const email = emailField.value.trim();
    const password = passwordField.value;

    if (!email || !password) {
      showMessage("Enter your email and password.", true);
      return;
    }

    loginInProgress = true;
    setLoading(true);

    showMessage("Connecting to Firebase...");

    try {
      const credential = await loginUser(email, password);

      // Firebase returns UserCredential.
      // The authenticated user is credential.user.
      const authenticatedUser = credential.user;

      if (!authenticatedUser) {
        throw new Error(
          "Firebase login succeeded but no user was returned."
        );
      }

      if (!isOwner(authenticatedUser)) {
        await logoutUser();

        showMessage(
          "Access denied. This account is not the X GIRL owner.",
          true
        );

        return;
      }

      showMessage("Owner verified. Opening dashboard...");

      window.location.replace("./dashboard.html");

    } catch (error) {
      console.error("X GIRL login error:", error);

      const messages = {
        "auth/invalid-credential":
          "Incorrect email or password.",
        "auth/user-not-found":
          "No account was found with this email.",
        "auth/wrong-password":
          "Incorrect email or password.",
        "auth/invalid-email":
          "Enter a valid email address.",
        "auth/too-many-requests":
          "Too many attempts. Please wait and try again.",
        "auth/network-request-failed":
          "Network error. Check your internet connection.",
        "auth/user-disabled":
          "This account has been disabled."
      };

      showMessage(
        messages[error.code] ||
        "Login failed: " + (error.message || "Unknown error."),
        true
      );

    } finally {
      loginInProgress = false;
      setLoading(false);
    }
  });
}
