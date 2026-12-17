// X GIRL — OWNER ADMINISTRATION

import { database } from "./firebase.js";
import {
  loginUser,
  logoutUser,
  monitorUser
} from "./auth.js";
import { isOwner } from "./owner.js";

import {
  ref,
  get,
  set,
  remove
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

// ELEMENTS

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");

const loginForm = document.getElementById("ownerLoginForm");
const emailInput = document.getElementById("ownerEmail");
const passwordInput = document.getElementById("ownerPassword");
const loginButton = document.getElementById("loginButton");
const message = document.getElementById("message");

const content = document.getElementById("adminContent");

const videosButton = document.getElementById("videosButton");
const partnersButton = document.getElementById("partnersButton");
const financeButton = document.getElementById("financeButton");
const siteButton = document.getElementById("siteButton");
const logoutButton = document.getElementById("logoutButton");

let loginInProgress = false;

// SCREEN CONTROL

function showLogin() {
  loginPanel.style.display = "block";
  dashboard.style.display = "none";
}

function showDashboard() {
  loginPanel.style.display = "none";
  dashboard.style.display = "block";
}

function showMessage(text, success = false) {
  message.textContent = text;
  message.style.color = success ? "#55dd88" : "#ff7777";
}

// DASHBOARD CONTENT

function showSection(title, text) {
  content.replaceChildren();

  const heading = document.createElement("h3");
  heading.textContent = title;

  const paragraph = document.createElement("p");
  paragraph.textContent = text;

  content.append(heading, paragraph);
}

// LOGIN

loginForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  if (loginInProgress) return;

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showMessage("Enter your email and password.");
    return;
  }

  loginInProgress = true;
  loginButton.disabled = true;
  loginButton.textContent = "SIGNING IN...";

  showMessage("Checking your login details...");

  try {
    const result = await loginUser(email, password);

    if (!result || !result.user) {
      throw new Error("Firebase did not return a signed-in account.");
    }

    if (!isOwner(result.user)) {
      await logoutUser();
      throw new Error("This account does not have owner permission.");
    }

    showMessage("Owner login successful.", true);

    // Open dashboard only after owner verification.
    showDashboard();

    // Do not clear the password on a failed login.
    // Clear it after successful authentication.
    passwordInput.value = "";

    showSection(
      "Welcome to X GIRL",
      "Owner access confirmed. Select an administration section."
    );

  } catch (error) {
    console.error("X GIRL login error:", error);

    // Keep login panel and entered values visible.
    showLogin();

    showMessage(
      error.code
        ? "Login failed: " + error.code
        : "Login failed: " + error.message
    );

  } finally {
    loginInProgress = false;
    loginButton.disabled = false;
    loginButton.textContent = "LOGIN";
  }
});

// VIDEO MANAGEMENT

videosButton.addEventListener("click", async function() {
  try {
    const videos = await import("./videos.js");

    content.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Video Management";

    content.appendChild(heading);

    if (typeof videos.getAllVideos === "function") {
      const result = await videos.getAllVideos();

      const output = document.createElement("pre");
      output.textContent = JSON.stringify(result, null, 2);

      content.appendChild(output);
    } else {
      showSection(
        "Video Management",
        "Video module loaded. Its management functions need to be connected."
      );
    }

  } catch (error) {
    showSection("Video Management", error.message);
  }
});

// PARTNERSHIPS

partnersButton.addEventListener("click", async function() {
  try {
    const snapshot = await get(ref(database, "partners"));

    const data = snapshot.exists()
      ? snapshot.val()
      : {};

    content.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Partnerships";

    const output = document.createElement("pre");
    output.textContent = JSON.stringify(data, null, 2);

    content.append(heading, output);

  } catch (error) {
    showSection("Partnerships", error.message);
  }
});

// FINANCE

financeButton.addEventListener("click", async function() {
  try {
    const snapshot = await get(ref(database, "finance"));

    const data = snapshot.exists()
      ? snapshot.val()
      : {};

    content.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Finance";

    const output = document.createElement("pre");
    output.textContent = JSON.stringify(data, null, 2);

    content.append(heading, output);

  } catch (error) {
    showSection("Finance", error.message);
  }
});

// SITE ADMINISTRATION

siteButton.addEventListener("click", function() {
  showSection(
    "Site Administration",
    "Owner site administration is ready for its settings and controls."
  );
});

// LOGOUT

logoutButton.addEventListener("click", async function() {
  try {
    await logoutUser();
    showLogin();
    showMessage("You have signed out.");
    passwordInput.value = "";
  } catch (error) {
    showSection("Logout error", error.message);
  }
});

// AUTHENTICATION MONITOR

monitorUser(function(user) {
  if (user && isOwner(user)) {
    showDashboard();
  } else {
    showLogin();
  }
});

// INITIAL STATE

showLogin();
showMessage("Login system ready. Enter your owner details.");
