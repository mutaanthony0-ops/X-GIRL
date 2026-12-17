
import { requestSubscription, getMySubscription } from "./subscriptions.js";

const plans = [
  {
    id: "weekly",
    name: "WEEKLY PREMIUM",
    description: "Premium access for one week."
  },
  {
    id: "monthly",
    name: "MONTHLY PREMIUM",
    description: "Premium access for one month."
  },
  {
    id: "yearly",
    name: "YEARLY PREMIUM",
    description: "Premium access for one year."
  }
];

function showMessage(message) {
  const messageBox = document.getElementById("premiumMessage");

  if (messageBox) {
    messageBox.textContent = message;
  }
}

async function loadPremiumStatus() {
  try {
    const subscription = await getMySubscription();

    if (subscription) {
      showMessage("Your premium subscription is active.");
    }
  } catch (error) {
    console.error("Premium status error:", error);
  }
}

function displayPremiumPlans() {
  const section = document.getElementById("premium");

  if (!section) return;

  section.innerHTML = `
    <h2>PREMIUM MEMBERSHIP</h2>
    <p>Choose your preferred membership period.</p>
    <div id="premiumPlans"></div>
    <p id="premiumMessage" aria-live="polite"></p>
  `;

  const container = document.getElementById("premiumPlans");

  plans.forEach((plan) => {
    const card = document.createElement("div");

    card.style.cssText = `
      background:#21151e;
      border:1px solid #63304e;
      border-radius:10px;
      padding:20px;
      margin:15px auto;
      max-width:450px;
      text-align:center;
    `;

    const heading = document.createElement("h3");
    heading.textContent = plan.name;

    const description = document.createElement("p");
    description.textContent = plan.description;

    const button = document.createElement("button");
    button.textContent = "REQUEST MEMBERSHIP";

    button.style.cssText = `
      padding:12px 20px;
      background:#e94b9a;
      color:white;
      border:0;
      border-radius:6px;
      font-weight:bold;
      cursor:pointer;
    `;

    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "PLEASE WAIT...";

      try {
        await requestSubscription(plan.id);
        showMessage("Your subscription request has been submitted.");
        button.textContent = "REQUEST SUBMITTED";
      } catch (error) {
        console.error("Subscription request failed:", error);
        showMessage("Please log in before requesting premium membership.");
        button.disabled = false;
        button.textContent = "REQUEST MEMBERSHIP";
      }
    });

    card.append(heading, description, button);
    container.appendChild(card);
  });

  loadPremiumStatus();
}

displayPremiumPlans();
