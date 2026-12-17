
import "./age-gate.js";
import "./display.js";
import "./ad-gate.js";
import "./player-init.js";
import "./premium.js";
import "./partnership-display.js";

import { monitorUser } from "./auth.js";
import { getVideos } from "./videos.js";
import { getPartnerships } from "./partnerships.js";
import { trackPageVisit } from "./analytics.js";

async function initializeXGirl() {
  try {
    trackPageVisit("home");

    monitorUser((user) => {
      window.dispatchEvent(
        new CustomEvent("xgirl:auth", {
          detail: { user }
        })
      );
    });

    const [videos, partnerships] = await Promise.all([
      getVideos(),
      getPartnerships()
    ]);

    window.dispatchEvent(
      new CustomEvent("xgirl:content", {
        detail: {
          videos,
          partnerships
        }
      })
    );

  } catch (error) {
    console.error("X GIRL initialization error:", error);
  }
}

initializeXGirl();
