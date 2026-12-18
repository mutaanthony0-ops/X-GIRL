
const status = document.getElementById("status");
const dashboardContent = document.getElementById("dashboardContent");
const logoutButton = document.getElementById("logoutButton");

function showError(message) {
  status.textContent = message;
  dashboardContent.style.display = "none";
}

async function startDashboard() {
  status.textContent = "Connecting to Firebase authentication...";

  try {
    const [{ auth }, { isOwner }, firebaseAuth] = await Promise.all([
      import("./firebase.js"),
      import("./owner.js"),
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js")
    ]);

    const { onAuthStateChanged, signOut } = firebaseAuth;

    status.textContent = "Checking owner's access...";

    onAuthStateChanged(
      auth,
      user => {
        if (!user) {
          showError(
            "No owner session found. Please sign in using the authorized owner account."
          );
          return;
        }

        if (!isOwner(user)) {
          showError("Access denied. This account is not the website owner.");
          return;
        }

        status.textContent =
          "Owner verified. Welcome to X GIRL administration.";

        dashboardContent.style.display = "block";
      },
      error => {
        console.error("Owner authentication error:", error);
        showError("Authentication error: " + error.message);
      }
    );

    logoutButton.addEventListener("click", async () => {
      try {
        await signOut(auth);
        window.location.href = "./index.html";
      } catch (error) {
        showError("Logout failed: " + error.message);
      }
    });

  } catch (error) {
    console.error("Dashboard initialization failed:", error);
    showError("Dashboard error: " + error.message);
  }
}

startDashboard();
