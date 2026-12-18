
import {
  registerUser,
  loginUser,
  logoutUser,
  monitorUser
} from "./auth.js";

function createAccountSection() {
  const main = document.querySelector("main");
  if (!main) {
    console.error("X GIRL: Main element not found.");
    return;
  }

  let section = document.getElementById("account");

  if (section) return;

  section = document.createElement("section");
  section.id = "account";
  section.style.cssText = "margin-top:45px;";

  section.innerHTML = `
    <h2 class="section-title">MY ACCOUNT</h2>

    <div style="
      max-width:450px;
      margin:auto;
      padding:22px;
      background:#171717;
      border:1px solid #333;
      border-radius:10px;
    ">
      <p id="accountStatus" aria-live="polite">
        Checking account...
      </p>

      <form id="accountForm">
        <input
          id="accountEmail"
          type="email"
          placeholder="Email address"
          autocomplete="email"
          required
          style="width:100%;padding:13px;margin:8px 0;background:#222;color:white;border:1px solid #444;border-radius:5px;"
        >

        <input
          id="accountPassword"
          type="password"
          placeholder="Password"
          minlength="6"
          autocomplete="current-password"
          required
          style="width:100%;padding:13px;margin:8px 0;background:#222;color:white;border:1px solid #444;border-radius:5px;"
        >

        <button type="submit" id="loginButton" style="
          width:100%;padding:13px;margin-top:10px;
          background:#e94b9a;color:white;border:0;
          border-radius:5px;font-weight:bold;
        ">LOG IN</button>

        <button type="button" id="registerButton" style="
          width:100%;padding:13px;margin-top:10px;
          background:#333;color:white;border:0;
          border-radius:5px;font-weight:bold;
        ">CREATE ACCOUNT</button>
      </form>

      <button type="button" id="logoutButton" style="
        display:none;width:100%;padding:13px;margin-top:12px;
        background:#444;color:white;border:0;border-radius:5px;
      ">LOG OUT</button>

      <p id="accountMessage" aria-live="polite"></p>
    </div>
  `;

  main.appendChild(section);

  const form = section.querySelector("#accountForm");
  const email = section.querySelector("#accountEmail");
  const password = section.querySelector("#accountPassword");
  const status = section.querySelector("#accountStatus");
  const message = section.querySelector("#accountMessage");
  const loginButton = section.querySelector("#loginButton");
  const registerButton = section.querySelector("#registerButton");
  const logoutButton = section.querySelector("#logoutButton");

  let busy = false;

  function setBusy(value) {
    busy = value;
    loginButton.disabled = value;
    registerButton.disabled = value;
    logoutButton.disabled = value;
  }

  function showMessage(text, error = false) {
    message.textContent = text;
    message.style.color = error ? "#ff7777" : "#70d990";
  }

  // LOGIN
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (busy || !form.reportValidity()) return;

    setBusy(true);
    showMessage("Logging in...");

    try {
      await loginUser(
        email.value.trim(),
        password.value
      );

      password.value = "";
      showMessage("Login successful.");
    } catch (error) {
      console.error("X GIRL login error:", error);
      showMessage(error.message || "Login failed.", true);
    } finally {
      setBusy(false);
    }
  });

  // REGISTRATION
  registerButton.addEventListener("click", async () => {
    if (busy || !form.reportValidity()) return;

    setBusy(true);
    showMessage("Creating your account...");

    try {
      await registerUser(
        email.value.trim(),
        password.value
      );

      password.value = "";
      showMessage("Account created successfully.");
    } catch (error) {
      console.error("X GIRL registration error:", error);
      showMessage(error.message || "Registration failed.", true);
    } finally {
      setBusy(false);
    }
  });

  // LOGOUT
  logoutButton.addEventListener("click", async () => {
    if (busy) return;

    setBusy(true);
    showMessage("Logging out...");

    try {
      await logoutUser();
      password.value = "";
      showMessage("You have successfully logged out.");
    } catch (error) {
      console.error("X GIRL logout error:", error);
      showMessage(error.message || "Logout failed.", true);
    } finally {
      setBusy(false);
    }
  });

  // FIREBASE AUTHENTICATION STATE
  monitorUser(
    user => {
      if (user) {
        status.textContent = `Logged in: ${user.email || "Account active"}`;
        form.style.display = "none";
        logoutButton.style.display = "block";
      } else {
        status.textContent = "You are not logged in.";
        form.style.display = "block";
        logoutButton.style.display = "none";
      }
    },
    error => {
      console.error("X GIRL account monitoring error:", error);
      status.textContent = "Could not verify your account.";
      showMessage(error.message || "Authentication error.", true);
    }
  );
}

createAccountSection();
