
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

  const email = emailField.value.trim();
  const password = passwordField.value;

  if (!email || !password || button.disabled) return;

  button.disabled = true;
  button.textContent = "VERIFYING...";
  message.textContent = "Checking owner account...";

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

    message.textContent = "Login successful.";
    window.location.assign("./dashboard.html");

  } catch (error) {
    message.textContent = error.code || error.message || "Login failed.";
    button.disabled = false;
    button.textContent = "LOGIN";
  }
});
