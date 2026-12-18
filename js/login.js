
import { auth } from "./firebase.js";
import { isOwner } from "./owner.js";

import {
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const form = document.getElementById("loginForm");
const emailField = document.getElementById("email");
const passwordField = document.getElementById("password");
const button = document.getElementById("loginButton");
const message = document.getElementById("message");

function showMessage(text) {
  if (message) message.textContent = text;
}

if (!form || !emailField || !passwordField || !button || !message) {
  showMessage("Login page setup error. Check login.html element IDs.");
} else {
  emailField.value = "mutaanthony53@gmail.com";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailField.value.trim();
    const password = passwordField.value;

    if (!email || !password || button.disabled) {
      showMessage("Enter your password.");
      return;
    }

    button.disabled = true;
    button.textContent = "VERIFYING...";
    showMessage("Connecting to Firebase...");

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (!isOwner(result.user)) {
        await signOut(auth);
        showMessage("Access denied: owner account required.");
        button.disabled = false;
        button.textContent = "LOGIN";
        return;
      }

      showMessage("Login successful. Opening dashboard...");

      window.location.href = "./dashboard.html";

    } catch (error) {
      showMessage(
        "Login failed: " + (error.code || error.message)
      );

      button.disabled = false;
      button.textContent = "LOGIN";
    }
  });
}
