const premiumSection = document.getElementById("premium");

function initializePremium() {
  if (!premiumSection) {
    console.log("X GIRL premium section not found.");
    return;
  }

  premiumSection.innerHTML = `
    <h2>PREMIUM VIDEOS</h2>
    <p>Premium membership will be available later.</p>
    <p>Stay tuned for updates.</p>
  `;

  console.log("X GIRL premium section initialized.");
}

initializePremium();

export { initializePremium };
