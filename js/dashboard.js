
import { auth } from "./firebase.js";
import { isOwner } from "./owner.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const status = document.getElementById("status");
const dashboardContent = document.getElementById("dashboardContent");
const logoutButton = document.getElementById("logoutButton");

function showAccessDenied(message) {
  status.textContent = message;
  dashboardContent.style.display = "none";
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    showAccessDenied(
      "You are not signed in. Please sign in through the authorized owner account."
    );
    return;
  }

  if (!isOwner(user)) {
    showAccessDenied("Access denied. Owner account required.");
    return;
  }

  status.textContent = "Owner verified. Welcome to X GIRL administration.";
  dashboardContent.style.display = "block";
});

logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.href = "../index.html";
  } catch (error) {
    status.textContent = "Logout failed: " + error.message;
  }
});
