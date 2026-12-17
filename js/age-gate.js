const AGE_KEY = "xgirl_age_verified";

function showAgeGate() {
  if (sessionStorage.getItem(AGE_KEY) === "yes") return;

  const overlay = document.createElement("div");

  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "10000",
    background: "rgba(0,0,0,0.97)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px"
  });

  const panel = document.createElement("div");

  Object.assign(panel.style, {
    width: "100%",
    maxWidth: "420px",
    background: "#202020",
    color: "#fff",
    padding: "28px 20px",
    borderRadius: "10px",
    textAlign: "center",
    fontFamily: "Arial, sans-serif"
  });

  const heading = document.createElement("h2");
  heading.textContent = "X GIRL — 18+ ONLY";

  const message = document.createElement("p");
  message.textContent =
    "This website is intended only for adults aged 18 and above. Please confirm your age to continue.";

  const confirmButton = document.createElement("button");
  confirmButton.textContent = "I AM 18 OR OLDER";

  Object.assign(confirmButton.style, {
    width: "100%",
    padding: "14px",
    background: "#ff287d",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    fontWeight: "bold",
    marginTop: "15px",
    cursor: "pointer"
  });

  const exitLink = document.createElement("a");
  exitLink.textContent = "I AM UNDER 18 — LEAVE";
  exitLink.href = "https://www.google.com";

  Object.assign(exitLink.style, {
    display: "block",
    marginTop: "18px",
    color: "#ccc",
    fontSize: "13px"
  });

  confirmButton.addEventListener("click", () => {
    sessionStorage.setItem(AGE_KEY, "yes");
    overlay.remove();
  });

  panel.append(heading, message, confirmButton, exitLink);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", showAgeGate);
} else {
  showAgeGate();
}
