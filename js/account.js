
import {
  registerUser,
  loginUser,
  logoutUser,
  monitorUser
} from "./auth.js";

function createAccountSection() {
  const main = document.querySelector("main");
  if (!main) return;

  let section = document.getElementById("account");

  if (!section) {
    section = document.createElement("section");
    section.id = "account";
    section.style.cssText = "margin-top:45px;";
    main.appendChild(section);
  }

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
      <p id="accountStatus">Checking account...</p>

      <form id="accountForm">
        <input
          id="accountEmail"
          type="email"
          placeholder="Email address"
          required
          style="width:100%;padding:13px;margin:8px 0;background:#222;color:white;border:1px solid #444;border-radius:5px;"
        >

        <input
          id="accountPassword"
          type="password"
          placeholder="Password"
          minlength="6"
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

      <button id="logoutButton" style="
        display:none;width:100%;padding:13px;margin-top:12px;
        background:#444;color:white;border:0;border-radius:5px;
      ">LOG OUT</button>

      <p id="accountMessage" aria-live="polite"></p>
    </div>
  `;

  const form = document.getElementById("accountForm");
  const email = document.getElementById("accountEmail");
  const password = document.getElementById("accountPassword");
  const status = document.getElementById("accountStatus");
  const message = document.getElementById("accountMessage");
  const loginButton = document.getElementById("loginButton");
  const registerButton = document.getElementById("registerButton");
  const logoutButton = document.getElementById("logoutButton");

  loginButton.addEventListener("click", async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    try {
      loginButton.disabled = true;
      message.textContent = "Logging in...";

      await loginUser(email.value.trim(), password.value);

      message.textContent = "Login successful.";
    } catch (error) {
      message.textContent = error.message || "Login failed.";
    } finally {
      loginButton.disabled = false;
    }
  });

  registerButton.addEventListener("click", async () => {
    if (!form.reportValidity()) return;

    try {
      registerButton.disabled = true;
      message.textContent = "Creating your account...";

      await registerUser(email.value.trim(), password.value);

      message.textContent = "Account created successfully.";
    } catch (error) {
      message.textContent = error.message || "Registration failed.";
    } finally {
      registerButton.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      await logoutUser();
      message.textContent = "You have logged out.";
    } catch (error) {
      message.textContent = error.message || "Logout failed.";
    }
  });

  monitorUser((user) => {
    if (user) {
      status.textContent = `Logged in: ${user.email}`;
      form.style.display = "none";
      logoutButton.style.display = "block";
    } else {
      status.textContent = "You are not logged in.";
      form.style.display = "block";
      logoutButton.style.display = "none";
    }
  });
}

createAccountSection();
