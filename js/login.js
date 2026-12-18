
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

emailField.value = "mutaanthony53@gmail.com";

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (button.disabled) return;

  const email = emailField.value.trim();
  const password = passwordField.value;

  button.disabled = true;
  button.textContent = "VERIFYING...";
  message.textContent = "Connecting to Firebase...";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (!isOwner(result.user)) {
      await signOut(auth);
      throw new Error("This account is not authorized as the owner.");
    }

    message.textContent = "Login successful. Opening dashboard...";

    window.location.href = "./dashboard.html";

  } catch (error) {
    message.textContent =
      error.code || error.message || "Login failed.";

    passwordField.value = "";
    button.disabled = false;
    button.textContent = "LOGIN";
  }
});
