
/* =====================================
   X GIRL — OWNER DASHBOARD
   Login Redirect and Logout Fix
===================================== */

import {
  waitForAuth,
  monitorUser,
  logoutUser
} from "./auth.js";

import { isOwner } from "./owner.js";

const status = document.getElementById("status");
const dashboardContent = document.getElementById("dashboardContent");
const logoutButton = document.getElementById("logoutButton");

let started = false;
let loggingOut = false;

function showStatus(message, error = false) {
  if (!status) return;

  status.textContent = message;
  status.style.color = error ? "#ff7777" : "#ffffff";
}

function hideDashboard() {
  if (dashboardContent) {
    dashboardContent.style.display = "none";
  }
}

function showDashboard() {
  if (dashboardContent) {
    dashboardContent.style.display = "block";
  }
}

async function handleLogout() {
  if (loggingOut) return;

  loggingOut = true;

  if (logoutButton) {
    logoutButton.disabled = true;
  }

  showStatus("Signing out...");
  hideDashboard();

  try {
    await logoutUser();

    window.location.replace("./login.html");
  } catch (error) {
    console.error("X GIRL logout error:", error);

    showStatus(
      "Logout failed: " + error.message,
      true
    );

    loggingOut = false;

    if (logoutButton) {
      logoutButton.disabled = false;
    }
  }
}

/* Attach logout BEFORE checking authentication. */
if (logoutButton) {
  logoutButton.addEventListener("click", handleLogout);
}

async function startDashboard() {
  if (started) return;
  started = true;

  if (!status || !dashboardContent || !logoutButton) {
    console.error("Dashboard HTML elements are missing.");
    return;
  }

  hideDashboard();
  showStatus("Checking owner session...");

  try {
    const user = await waitForAuth();

    if (!user) {
      showStatus("No active session. Redirecting to login...");
      window.location.replace("./login.html");
      return;
    }

    if (!isOwner(user)) {
      showStatus("Access denied. Owner account required.", true);
      window.location.replace("./login.html");
      return;
    }

    showStatus("Owner verified. Welcome to X GIRL.");
    showDashboard();

    monitorUser(
      currentUser => {
        if (!currentUser || !isOwner(currentUser)) {
          hideDashboard();
          showStatus("Session ended. Returning to login...", true);
          window.location.replace("./login.html");
          return;
        }

        showStatus("Owner verified. Welcome to X GIRL.");
        showDashboard();
      },
      error => {
        console.error("Authentication monitor error:", error);
        hideDashboard();
        showStatus("Authentication error: " + error.message, true);
      }
    );

  } catch (error) {
    console.error("Dashboard initialization error:", error);

    showStatus(
      "Authentication error: " + error.message,
      true
    );
  }
}

startDashboard();
