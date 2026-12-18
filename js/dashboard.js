
/* =====================================
   X GIRL — OWNER DASHBOARD
===================================== */

const status = document.getElementById("status");
const dashboardContent = document.getElementById("dashboardContent");
const logoutButton = document.getElementById("logoutButton");

let logoutInProgress = false;
let dashboardStarted = false;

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
    const [
      { auth, waitForAuth, monitorUser, logoutUser },
      { isOwner }
    ] = await Promise.all([
      import("./auth.js"),
      import("./owner.js")
    ]);

    showStatus("Restoring your owner session...");

    // Wait until Firebase has restored authentication.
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

    showStatus("Owner verified. Welcome to X GIRL administration.");
    showDashboard();

    // Continue monitoring authentication changes.
    monitorUser(
      currentUser => {
        if (!currentUser) {
          hideDashboard();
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
          "Dashboard authentication monitoring error:",
          error
        );

        showError(
          "Authentication monitoring failed: " + error.message
        );
      }
    );

    // LOGOUT
    logoutButton.addEventListener("click", async () => {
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
        console.error("Dashboard logout error:", error);

        showError(
          "Logout failed: " + error.message
        );

        showDashboard();
        logoutInProgress = false;
        logoutButton.disabled = false;
      }
    });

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
