
import {
  registerUser,
  loginUser,
  monitorUser
} from "./auth.js";

import {
  requestSubscription,
  getMySubscription,
  SUBSCRIPTION_PLANS
} from "./subscriptions.js";

let currentUser = null;
let selectedPlan = null;

const plans = [
  SUBSCRIPTION_PLANS.weekly,
  SUBSCRIPTION_PLANS.monthly,
  SUBSCRIPTION_PLANS.yearly
];

monitorUser((user) => {
  currentUser = user || null;
});

function closeModal() {
  document.getElementById("xgirlLoginModal")?.remove();
}

async function submitRequest() {
  if (!selectedPlan) return;

  try {
    await requestSubscription(selectedPlan.id);
    closeModal();

    alert(
      "Your subscription request has been recorded. " +
      "Card payment checkout will be available once the payment provider is connected."
    );
  } catch (error) {
    alert(error.message || "Unable to submit your request.");
  }
}

function openAccountModal() {
  if (document.getElementById("xgirlLoginModal")) return;

  const modal = document.createElement("div");
  modal.id = "xgirlLoginModal";

  modal.style.cssText = `
    position:fixed;inset:0;z-index:99999;
    background:rgba(0,0,0,.9);
    display:flex;align-items:center;justify-content:center;
    padding:18px;
  `;

  modal.innerHTML = `
    <div style="
      background:#191919;color:white;width:100%;
      max-width:400px;padding:25px;border-radius:12px;
      box-sizing:border-box;position:relative;
    ">
      <button id="closeAccount" style="
        position:absolute;right:12px;top:10px;
        background:none;color:white;border:0;font-size:25px;
      ">×</button>

      <h2 style="color:#ed4c9b;">Premium Account</h2>
      <p id="selectedPlanText" style="color:#ccc;"></p>

      <div style="display:flex;gap:10px;margin:20px 0;">
        <button id="loginTab" style="
          flex:1;padding:12px;background:#ed4c9b;
          color:white;border:0;border-radius:6px;
        ">LOGIN</button>

        <button id="registerTab" style="
          flex:1;padding:12px;background:#333;
          color:white;border:0;border-radius:6px;
        ">REGISTER</button>
      </div>

      <form id="accountForm">
        <input id="accountEmail" type="email"
          placeholder="Email address" required
          autocomplete="email"
          style="
            width:100%;padding:13px;margin-bottom:12px;
            box-sizing:border-box;background:#292929;
            color:white;border:1px solid #555;border-radius:6px;
          ">

        <input id="accountPassword" type="password"
          placeholder="Password" required minlength="6"
          autocomplete="current-password"
          style="
            width:100%;padding:13px;margin-bottom:15px;
            box-sizing:border-box;background:#292929;
            color:white;border:1px solid #555;border-radius:6px;
          ">

        <button id="accountSubmit" type="submit" style="
          width:100%;padding:14px;background:#ed4c9b;
          color:white;border:0;border-radius:6px;font-weight:bold;
        ">LOGIN AND CONTINUE</button>
      </form>

      <p id="accountMessage" style="font-size:14px;"></p>
    </div>
  `;

  document.body.appendChild(modal);

  let mode = "login";

  const form = modal.querySelector("#accountForm");
  const email = modal.querySelector("#accountEmail");
  const password = modal.querySelector("#accountPassword");
  const message = modal.querySelector("#accountMessage");
  const submit = modal.querySelector("#accountSubmit");

  modal.querySelector("#selectedPlanText").textContent =
    `${selectedPlan.name} — $${selectedPlan.amountUSD.toFixed(2)} USD`;

  function setMode(nextMode) {
    mode = nextMode;

    modal.querySelector("#loginTab").style.background =
      mode === "login" ? "#ed4c9b" : "#333";

    modal.querySelector("#registerTab").style.background =
      mode === "register" ? "#ed4c9b" : "#333";

    submit.textContent = mode === "login"
      ? "LOGIN AND CONTINUE"
      : "CREATE ACCOUNT AND CONTINUE";

    password.autocomplete =
      mode === "login" ? "current-password" : "new-password";

    message.textContent = "";
  }

  modal.querySelector("#loginTab").onclick =
    () => setMode("login");

  modal.querySelector("#registerTab").onclick =
    () => setMode("register");

  modal.querySelector("#closeAccount").onclick = closeModal;

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    submit.disabled = true;
    submit.textContent = "PLEASE WAIT...";

    try {
      if (mode === "register") {
        await registerUser(email.value.trim(), password.value);
      } else {
        await loginUser(email.value.trim(), password.value);
      }

      const existing = await getMySubscription();

      if (existing) {
        message.textContent = "You already have an active subscription.";
        submit.disabled = false;
        submit.textContent = "CONTINUE";
        return;
      }

      await submitRequest();

    } catch (error) {
      message.textContent =
        error.message || "Unable to continue. Check your details.";

      submit.disabled = false;
      submit.textContent = mode === "login"
        ? "LOGIN AND CONTINUE"
        : "CREATE ACCOUNT AND CONTINUE";
    }
  });
}

function renderPremium() {
  const section = document.getElementById("premium");

  if (!section) {
    console.error("Premium section not found.");
    return;
  }

  section.innerHTML = `
    <div style="
      max-width:1000px;margin:auto;padding:35px 15px;
      text-align:center;
    ">
      <h2 style="color:#ed4c9b;">X GIRL PREMIUM</h2>

      <p style="color:#ccc;">
        Choose your subscription plan. Prices are displayed in USD.
      </p>

      <div style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(210px,1fr));
        gap:18px;margin-top:25px;
      ">
        ${plans.map(plan => `
          <div style="
            background:#191919;border:1px solid #393939;
            border-radius:12px;padding:25px 15px;
          ">
            <h3 style="color:white;">${plan.name}</h3>

            <div style="
              color:#ed4c9b;font-size:30px;
              font-weight:bold;margin:15px 0;
            ">
              $${plan.amountUSD.toFixed(2)}
            </div>

            <p style="color:#bbb;">${plan.durationDays} days</p>

            <button type="button"
              data-plan="${plan.id}"
              style="
                width:100%;padding:13px;background:#ed4c9b;
                color:white;border:0;border-radius:7px;
                font-weight:bold;cursor:pointer;
              ">
              CHOOSE PLAN
            </button>
          </div>
        `).join("")}
      </div>

      <p style="color:#999;font-size:12px;margin-top:20px;">
        Secure card checkout will be connected after payment-provider approval.
      </p>
    </div>
  `;

  section.querySelectorAll("[data-plan]").forEach(button => {
    button.addEventListener("click", async () => {
      selectedPlan = plans.find(
        plan => plan.id === button.dataset.plan
      );

      if (!selectedPlan) return;

      if (!currentUser) {
        openAccountModal();
        return;
      }

      try {
        const existing = await getMySubscription();

        if (existing) {
          alert("You already have an active Premium subscription.");
          return;
        }

        await submitRequest();

      } catch (error) {
        alert(error.message || "Unable to continue.");
      }
    });
  });
}

renderPremium();
