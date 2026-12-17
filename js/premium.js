
import {
  registerUser,
  loginUser,
  monitorUser
} from "./auth.js";

import {
  requestSubscription,
  getMySubscription
} from "./subscriptions.js";

let currentUser = null;
let selectedPlan = null;

const plans = [
  { id: "weekly", name: "Weekly Premium", period: "7 days" },
  { id: "monthly", name: "Monthly Premium", period: "30 days" },
  { id: "yearly", name: "Yearly Premium", period: "365 days" }
];

monitorUser((user) => {
  currentUser = user || null;
});

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.style.color = isError ? "#ff6b6b" : "#65d98b";
}

function closeLoginModal() {
  document.getElementById("xgirlLoginModal")?.remove();
}

async function submitSubscription() {
  if (!selectedPlan) return;

  try {
    const result = await requestSubscription(selectedPlan.id);

    closeLoginModal();

    alert(
      "Your Premium subscription request has been submitted. " +
      "Please wait for approval."
    );

    console.log("Subscription request:", result);
  } catch (error) {
    console.error("Subscription error:", error);
    alert(error.message || "Could not submit your subscription request.");
  }
}

function openLoginModal() {
  if (document.getElementById("xgirlLoginModal")) return;

  const modal = document.createElement("div");
  modal.id = "xgirlLoginModal";

  modal.style.cssText = `
    position:fixed;
    inset:0;
    z-index:99999;
    background:rgba(0,0,0,.88);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:18px;
  `;

  modal.innerHTML = `
    <div style="
      background:#171717;
      color:white;
      width:100%;
      max-width:400px;
      padding:25px;
      border-radius:14px;
      box-sizing:border-box;
      position:relative;
    ">
      <button id="xgirlCloseLogin" style="
        position:absolute;
        right:14px;
        top:12px;
        background:none;
        color:white;
        border:0;
        font-size:25px;
        cursor:pointer;
      ">×</button>

      <h2 style="color:#ed4c9b;margin-top:5px;">
        Premium Account
      </h2>

      <p id="xgirlSelectedPlan" style="color:#ccc;"></p>

      <div style="display:flex;gap:10px;margin:20px 0;">
        <button id="xgirlLoginTab" style="
          flex:1;padding:12px;background:#ed4c9b;
          color:white;border:0;border-radius:6px;
        ">LOGIN</button>

        <button id="xgirlRegisterTab" style="
          flex:1;padding:12px;background:#333;
          color:white;border:0;border-radius:6px;
        ">REGISTER</button>
      </div>

      <form id="xgirlAccountForm">
        <input id="xgirlEmail" type="email"
          placeholder="Email address" required
          autocomplete="email"
          style="
            width:100%;padding:13px;margin-bottom:12px;
            box-sizing:border-box;border-radius:6px;
            border:1px solid #555;background:#252525;color:white;
          ">

        <input id="xgirlPassword" type="password"
          placeholder="Password (at least 6 characters)" required
          minlength="6"
          autocomplete="current-password"
          style="
            width:100%;padding:13px;margin-bottom:15px;
            box-sizing:border-box;border-radius:6px;
            border:1px solid #555;background:#252525;color:white;
          ">

        <button id="xgirlSubmitAccount" type="submit" style="
          width:100%;padding:14px;background:#ed4c9b;
          color:white;border:0;border-radius:6px;
          font-weight:bold;cursor:pointer;
        ">LOGIN AND CONTINUE</button>
      </form>

      <p id="xgirlAccountMessage"
        style="font-size:14px;margin-top:15px;"></p>
    </div>
  `;

  document.body.appendChild(modal);

  let mode = "login";

  const form = modal.querySelector("#xgirlAccountForm");
  const emailInput = modal.querySelector("#xgirlEmail");
  const passwordInput = modal.querySelector("#xgirlPassword");
  const message = modal.querySelector("#xgirlAccountMessage");
  const submitButton = modal.querySelector("#xgirlSubmitAccount");
  const loginTab = modal.querySelector("#xgirlLoginTab");
  const registerTab = modal.querySelector("#xgirlRegisterTab");

  modal.querySelector("#xgirlSelectedPlan").textContent =
    "Selected plan: " + selectedPlan.name;

  function setMode(nextMode) {
    mode = nextMode;

    loginTab.style.background =
      mode === "login" ? "#ed4c9b" : "#333";

    registerTab.style.background =
      mode === "register" ? "#ed4c9b" : "#333";

    submitButton.textContent =
      mode === "login" ? "LOGIN AND CONTINUE" : "CREATE ACCOUNT AND CONTINUE";

    passwordInput.autocomplete =
      mode === "login" ? "current-password" : "new-password";

    message.textContent = "";
  }

  loginTab.addEventListener("click", () => setMode("login"));
  registerTab.addEventListener("click", () => setMode("register"));

  modal.querySelector("#xgirlCloseLogin").addEventListener(
    "click",
    closeLoginModal
  );

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeLoginModal();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    submitButton.disabled = true;
    submitButton.textContent = "PLEASE WAIT...";

    try {
      if (mode === "register") {
        await registerUser(email, password);
      } else {
        await loginUser(email, password);
      }

      showMessage(message, "Account confirmed. Submitting your request...");

      await submitSubscription();

    } catch (error) {
      console.error("Premium account error:", error);

      showMessage(
        message,
        error.message || "Unable to continue. Please check your details.",
        true
      );

      submitButton.disabled = false;
      submitButton.textContent =
        mode === "login"
          ? "LOGIN AND CONTINUE"
          : "CREATE ACCOUNT AND CONTINUE";
    }
  });
}

async function choosePremiumPlan(plan) {
  selectedPlan = plan;

  if (!currentUser) {
    openLoginModal();
    return;
  }

  try {
    const subscription = await getMySubscription();

    if (subscription) {
      alert("You already have an active Premium subscription.");
      return;
    }

    await submitSubscription();

  } catch (error) {
    console.error("Premium error:", error);
    alert(error.message || "Could not continue. Please try again.");
  }
}

function renderPremiumSection() {
  const section = document.getElementById("premium");

  if (!section) {
    console.error("Premium section not found in index.html");
    return;
  }

  section.innerHTML = `
    <div style="
      max-width:1000px;
      margin:auto;
      padding:35px 15px;
      text-align:center;
    ">
      <h2 style="color:#ed4c9b;">X GIRL PREMIUM</h2>

      <p style="color:#ccc;">
        Choose a Premium subscription plan.
        Sign in or create an account only when you choose a plan.
      </p>

      <div id="xgirlPremiumPlans" style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(210px,1fr));
        gap:18px;
        margin-top:25px;
      ">
        ${plans.map((plan) => `
          <div style="
            background:#191919;
            border:1px solid #393939;
            border-radius:12px;
            padding:24px 15px;
          ">
            <h3 style="color:white;">${plan.name}</h3>
            <p style="color:#bbb;">${plan.period}</p>
            <button
              type="button"
              data-plan="${plan.id}"
              style="
                width:100%;
                padding:13px;
                border:0;
                border-radius:7px;
                background:#ed4c9b;
                color:white;
                font-weight:bold;
                cursor:pointer;
              "
            >CHOOSE PLAN</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  section.querySelectorAll("[data-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      const plan = plans.find(
        (item) => item.id === button.dataset.plan
      );

      if (plan) choosePremiumPlan(plan);
    });
  });
}

renderPremiumSection();
