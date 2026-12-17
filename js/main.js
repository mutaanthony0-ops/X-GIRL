
import { monitorUser } from "./auth.js";
import { getVideos } from "./videos.js";
import { getPartnerships } from "./partnerships.js";
import { trackPageVisit } from "./analytics.js";

// Website initialization
async function initializeWebsite() {
  trackPageVisit("X GIRL Home");

  monitorUser((user) => {
    window.dispatchEvent(
      new CustomEvent("xgirl:auth", {
        detail: { user }
      })
    );
  });

  await loadHomeContent();
}

// Load homepage content
export async function loadHomeContent() {
  try {
    const [videos, partnerships] = await Promise.all([
      getVideos(6),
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
    console.error("Homepage loading error:", error);
  }
}

// Start X GIRL
initializeWebsite();
