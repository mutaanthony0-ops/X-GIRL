
import { auth } from "./firebase.js";
import { loginUser, logoutUser, monitorUser } from "./auth.js";
import { isOwner } from "./owner.js";

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const message = document.getElementById("message");
const adminContent = document.getElementById("adminContent");

function showLogin() {
  loginPanel.style.display = "block";
  dashboard.style.display = "none";
}

function showDashboard() {
  loginPanel.style.display = "none";
  dashboard.style.display = "block";
}

function showMessage(text) {
  message.textContent = text;
}

document.getElementById("ownerLoginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("ownerEmail").value.trim();
  const password = document.getElementById("ownerPassword").value;

  showMessage("Checking owner account...");

  try {
    const result = await loginUser(email, password);

    if (!isOwner(result.user)) {
      await logoutUser();
      showMessage("Access denied. This is not the authorized owner account.");
      return;
    }

    showMessage("");
    document.getElementById("ownerPassword").value = "";
    showDashboard();

  } catch (error) {
    console.error(error);
    showMessage("Login failed. Check your email and password.");
  }
});

monitorUser((user) => {
  if (user && isOwner(user)) {
    showDashboard();
  } else {
    showLogin();

    if (user && !isOwner(user)) {
      logoutUser();
    }
  }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  await logoutUser();
  showLogin();
});

function showSection(title, description) {
  adminContent.innerHTML = `
    <h2>${title}</h2>
    <p>${description}</p>
    <p>Management tools will be connected in the next steps.</p>
  `;
}

document.getElementById("videosButton").addEventListener("click", () => {
  showSection("Video Management", "Upload and manage video covers, titles and DoodStream links.");
});

document.getElementById("partnersButton").addEventListener("click", () => {
  showSection("Partnerships", "Manage approved video partners, agreements and referral links.");
});

document.getElementById("financeButton").addEventListener("click", () => {
  showSection("Finances & Commissions", "Review recorded earnings, commissions and financial records.");
});

document.getElementById("siteButton").addEventListener("click", () => {
  showSection("Site Administration", "Manage website settings and administration.");
});
