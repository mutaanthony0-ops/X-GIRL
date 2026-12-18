
import { auth } from "./firebase.js";
import { isOwner } from "./owner.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const status = document.getElementById("status");
const content = document.getElementById("dashboardContent");
const logoutButton = document.getElementById("logoutButton");

content.style.display = "none";

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.replace("./login.html");
    return;
  }

  if (!isOwner(user)) {
    signOut(auth).finally(() => {
      window.location.replace("./login.html");
    });
    return;
  }

  status.textContent = "Owner account verified.";
  content.style.display = "block";
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    await signOut(auth);
    window.location.replace("./login.html");
  } catch (error) {
    status.textContent = "Logout failed: " + error.message;
    logoutButton.disabled = false;
  }
});
