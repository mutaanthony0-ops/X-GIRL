
import { getPartnerships } from "./partnerships.js";

async function displayPartnerships() {
  const main = document.querySelector("main");

  if (!main) return;

  let section = document.getElementById("partnerships");

  if (!section) {
    section = document.createElement("section");
    section.id = "partnerships";
    section.style.cssText = "margin-top:45px;";
    main.appendChild(section);
  }

  section.innerHTML = `
    <h2 class="section-title">OUR PARTNERS</h2>
    <div id="partnershipGrid"></div>
  `;

  const grid = document.getElementById("partnershipGrid");

  grid.style.cssText = `
    display:grid;
    grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
    gap:15px;
  `;

  try {
    const partnerships = await getPartnerships();

    if (!Array.isArray(partnerships) || partnerships.length === 0) {
      grid.textContent = "Partnership opportunities coming soon.";
      return;
    }

    partnerships.forEach((partner) => {
      const card = document.createElement("article");

      card.style.cssText = `
        background:#171717;
        border:1px solid #333;
        border-radius:9px;
        padding:18px;
      `;

      const name = document.createElement("h3");
      name.textContent =
        partner.name || partner.title || "Our Partner";

      const description = document.createElement("p");
      description.textContent =
        partner.description || "Explore our partner.";

      description.style.color = "#aaa";

      card.append(name, description);

      const link = partner.website || partner.url || partner.link;

      if (link) {
        try {
          const parsedURL = new URL(link);

          if (parsedURL.protocol === "https:" || parsedURL.protocol === "http:") {
            const button = document.createElement("a");
            button.href = parsedURL.href;
            button.target = "_blank";
            button.rel = "noopener noreferrer sponsored";
            button.textContent = "VISIT PARTNER";
            button.style.cssText = `
              display:inline-block;
              padding:10px 15px;
              background:#e94b9a;
              color:white;
              text-decoration:none;
              border-radius:5px;
              font-weight:bold;
              font-size:13px;
            `;
            card.appendChild(button);
          }
        } catch (error) {
          console.warn("Invalid partner link:", error);
        }
      }

      grid.appendChild(card);
    });

  } catch (error) {
    console.error("Partnership display error:", error);
    grid.textContent = "Unable to load partnerships.";
  }
}

displayPartnerships();
