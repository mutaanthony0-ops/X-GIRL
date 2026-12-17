const partnershipContainer = document.getElementById("partnershipDisplay");

export function displayPartnerships(partnerships = []) {
  if (!partnershipContainer) return;

  partnershipContainer.replaceChildren();

  if (!Array.isArray(partnerships) || partnerships.length === 0) {
    partnershipContainer.textContent = "";
    return;
  }

  partnerships.forEach((partner) => {
    const card = document.createElement("div");
    card.className = "partnership-card";

    const title = document.createElement("h3");
    title.textContent = partner.name || "Partner";

    const description = document.createElement("p");
    description.textContent = partner.description || "";

    card.append(title, description);
    partnershipContainer.appendChild(card);
  });
}

console.log("X GIRL partnership display initialized.");
