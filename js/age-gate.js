
const AGE_GATE_KEY = "xgirl_age_verified";

function showAgeGate() {
  if (sessionStorage.getItem(AGE_GATE_KEY) === "yes") {
    return;
  }

  const overlay = document.createElement("div");

  overlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:999999;
    background:rgba(0,0,0,.97);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:20px;
    font-family:Arial,sans-serif;
    color:white;
  `;

  const panel = document.createElement("div");

  panel.style.cssText = `
    width:100%;
    max-width:420px;
    text-align:center;
    background:#171717;
    padding:30px 22px;
    border-radius:14px;
    border:1px solid #333;
  `;

  const heading = document.createElement("h1");
  heading.textContent = "X GIRL";

  heading.style.cssText = `
    color:#e94b9a;
    font-size:34px;
    margin:0 0 15px;
  `;

  const message = document.createElement("p");
  message.textContent =
    "This website contains adults-only content. You must be at least 18 years old to enter.";

  message.style.cssText = `
    font-size:16px;
    line-height:1.6;
    margin-bottom:25px;
  `;

  const enterButton = document.createElement("button");
  enterButton.textContent = "I AM 18 OR OLDER";

  enterButton.style.cssText = `
    width:100%;
    padding:14px;
    background:#e94b9a;
    color:white;
    border:0;
    border-radius:7px;
    font-weight:bold;
    font-size:15px;
    margin-bottom:12px;
  `;

  const exitButton = document.createElement("button");
  exitButton.textContent = "I AM UNDER 18";

  exitButton.style.cssText = `
    width:100%;
    padding:13px;
    background:#333;
    color:white;
    border:0;
    border-radius:7px;
    font-size:15px;
  `;

  enterButton.addEventListener("click", () => {
    sessionStorage.setItem(AGE_GATE_KEY, "yes");
    overlay.remove();
  });

  exitButton.addEventListener("click", () => {
    panel.innerHTML = "";

    const denied = document.createElement("h2");
    denied.textContent = "Access denied";

    const explanation = document.createElement("p");
    explanation.textContent =
      "You must be at least 18 years old to access this website.";

    panel.append(denied, explanation);
  });

  panel.append(heading, message, enterButton, exitButton);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}

showAgeGate();
