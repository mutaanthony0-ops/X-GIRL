
/* =====================================
   X GIRL — PUBLIC PARTNERSHIP DISPLAY
===================================== */

const partnershipContainer = document.getElementById(
  "partnershipDisplay"
);

function createTextElement(tag, value, className) {
  const element = document.createElement(tag);

  element.textContent = value;

  if (className) {
    element.className = className;
  }

  return element;
}

function validWebsite(value) {
  if (typeof value !== "string") return null;

  try {
    const url = new URL(value);

    if (!["https:", "http:"].includes(url.protocol)) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

export function displayPartnerships(partnerships = []) {
  if (!partnershipContainer) {
    console.error(
      "X GIRL: Partnership display container not found."
    );
    return;
  }

  partnershipContainer.replaceChildren();

  if (!Array.isArray(partnerships)) {
    console.error("X GIRL: Invalid partnership data.");
    return;
  }

  // Only approved public partnerships are displayed.
  const approved = partnerships.filter(partner =>
    partner &&
    typeof partner === "object" &&
    partner.status === "approved" &&
    partner.isPublic !== false
  );

  if (approved.length === 0) {
    partnershipContainer.textContent =
      "No partnerships available at the moment.";
    return;
  }

  approved.forEach(partner => {
    const card = document.createElement("article");
    card.className = "partnership-card";

    const name =
      typeof partner.name === "string" && partner.name.trim()
        ? partner.name.trim()
        : "Partner";

    const title = createTextElement(
      "h3",
      name,
      "partnership-title"
    );

    card.appendChild(title);

    if (partner.description) {
      card.appendChild(
        createTextElement(
          "p",
          String(partner.description),
          "partnership-description"
        )
      );
    }

    if (partner.platform) {
      card.appendChild(
        createTextElement(
          "p",
          "Platform: " + String(partner.platform),
          "partnership-platform"
        )
      );
    }

    if (partner.type) {
      card.appendChild(
        createTextElement(
          "p",
          "Partnership: " + String(partner.type),
          "partnership-type"
        )
      );
    }

    const commission = Number(partner.commission);

    if (
      Number.isFinite(commission) &&
      commission >= 0 &&
      commission <= 100
    ) {
      card.appendChild(
        createTextElement(
          "p",
          "Commission: " + commission + "%",
          "partnership-commission"
        )
      );
    }

    const website = validWebsite(partner.website);

    if (website) {
      const link = document.createElement("a");

      link.href = website;
      link.textContent = "Visit partner website";
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      card.appendChild(link);
    }

    partnershipContainer.appendChild(card);
  });
}

export const renderPartnerships = displayPartnerships;

console.log(
  "X GIRL public partnership display initialized."
);
