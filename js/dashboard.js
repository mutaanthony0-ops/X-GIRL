
/* =====================================
   X GIRL — OWNER DASHBOARD
   Persistent Owner Authentication
===================================== */

import {
  waitForAuth,
  monitorUser,
  logoutUser
} from "./auth.js";

import {
  isOwner
} from "./owner.js";

const status = document.getElementById("status");
const dashboardContent = document.getElementById("dashboardContent");
const logoutButton = document.getElementById("logoutButton");

let logoutInProgress = false;
let dashboardStarted = false;
let authUnsubscribe = null;

function showStatus(message, isError = false) {
  if (!status) return;

  status.textContent = message;
  status.style.color = isError ? "#ff7777" : "#ffffff";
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

function showError(message) {
  showStatus(message, true);
  hideDashboard();
}

async function handleLogout() {
  if (logoutInProgress) return;

  logoutInProgress = true;
  logoutButton.disabled = true;

  showStatus("Signing out...");
  hideDashboard();

  try {
    await logoutUser();

    showStatus("Successfully logged out. Redirecting...");

    window.location.replace("./index.html");
  } catch (error) {
    console.error("X GIRL logout error:", error);

    showError("Logout failed: " + error.message);

    logoutInProgress = false;
    logoutButton.disabled = false;
  }
}

async function startDashboard() {
  if (dashboardStarted) return;

  dashboardStarted = true;

  if (!status || !dashboardContent || !logoutButton) {
    console.error(
      "X GIRL Dashboard: Required HTML elements are missing."
    );
    return;
  }

  hideDashboard();
  showStatus("Connecting to Firebase authentication...");

  try {
    showStatus("Restoring your owner session...");

    const user = await waitForAuth();

    if (!user) {
      showError(
        "No active account session. Please log in using the owner account."
      );
      return;
    }

    if (!isOwner(user)) {
      showError(
        "Access denied. This account is not authorized to administer X GIRL."
      );
      return;
    }

    showStatus(
      "Owner verified. Welcome to X GIRL administration."
    );

    showDashboard();

    // Monitor future authentication changes.
    authUnsubscribe = monitorUser(
      currentUser => {
        if (!currentUser) {
          showError(
            "Your session has ended. Please sign in again."
          );
          return;
        }

        if (!isOwner(currentUser)) {
          showError(
            "Access denied. Owner account required."
          );
          return;
        }

        showStatus(
          "Owner verified. Welcome to X GIRL administration."
        );

        showDashboard();
      },
      error => {
        console.error(
          "X GIRL authentication monitoring error:",
          error
        );

        showError(
          "Authentication monitoring failed: " +
          error.message
        );
      }
    );

    logoutButton.addEventListener(
      "click",
      handleLogout
    );

  } catch (error) {
    console.error(
      "X GIRL Dashboard initialization failed:",
      error
    );

    showError(
      "Dashboard initialization failed: " +
      (error.message || "Unknown error.")
    );
  }
}

startDashboard();
