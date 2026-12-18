
import "./age-gate.js";
import "./ad-gate.js";
import "./player-init.js";
import "./premium.js";

import { monitorUser } from "./auth.js";
import { getVideos } from "./videos.js";
import { trackPageVisit } from "./analytics.js";
import { displayVideos } from "./display.js";

const VIDEO_GRID_ID = "videoGrid";
const PAGINATION_ID = "xgirlPagination";
const VIDEOS_PER_PAGE = 6;

let allVideos = [];
let currentPage = 1;

const videoGrid = document.getElementById(VIDEO_GRID_ID);
const pagination = document.getElementById(PAGINATION_ID);

function showMessage(message) {
  if (videoGrid) videoGrid.textContent = message;
}

function renderPagination() {
  if (!pagination) return;

  pagination.replaceChildren();

  const totalPages = Math.ceil(allVideos.length / VIDEOS_PER_PAGE);

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(page);

    if (page === currentPage) {
      button.classList.add("active");
      button.setAttribute("aria-current", "page");
    }

    button.addEventListener("click", () => {
      currentPage = page;
      renderCurrentPage();

      document.getElementById("videos")?.scrollIntoView({
        behavior: "smooth"
      });
    });

    pagination.appendChild(button);
  }
}

function renderCurrentPage() {
  if (!videoGrid) return;

  const start = (currentPage - 1) * VIDEOS_PER_PAGE;
  const pageVideos = allVideos.slice(start, start + VIDEOS_PER_PAGE);

  if (!pageVideos.length) {
    showMessage("No published videos available yet.");
    if (pagination) pagination.replaceChildren();
    return;
  }

  displayVideos(pageVideos);
  renderPagination();
}

async function loadVideos() {
  if (!videoGrid) {
    console.error("X GIRL: videoGrid element is missing.");
    return;
  }

  showMessage("Loading videos...");

  if (pagination) pagination.replaceChildren();

  try {
    console.log("X GIRL: Connecting to publicVideos...");

    const videos = await getVideos();

    allVideos = Array.isArray(videos) ? videos : [];
    currentPage = 1;

    console.log("X GIRL: Videos received:", allVideos.length);

    if (allVideos.length === 0) {
      showMessage("No published videos available yet.");
      return;
    }

    renderCurrentPage();

  } catch (error) {
    console.error("X GIRL video loading error:", error);

    showMessage("");

    const message = document.createElement("p");
    message.textContent = "Videos could not load. Check your connection and try again.";
    message.style.cssText = "padding:20px;text-align:center;color:#ccc;";

    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "TRY AGAIN";
    retry.style.cssText = "display:block;margin:12px auto;padding:12px 25px;background:#e50914;color:white;border:0;border-radius:5px;";

    retry.addEventListener("click", loadVideos);

    videoGrid.append(message, retry);
  }
}

function initializeAuthentication() {
  try {
    monitorUser((user) => {
      document.dispatchEvent(
        new CustomEvent("xgirl:authentication-changed", {
          detail: {
            signedIn: Boolean(user),
            user: user || null
          }
        })
      );
    });
  } catch (error) {
    console.error("Authentication initialization error:", error);
  }
}

function initializeAnalytics() {
  trackPageVisit().catch((error) => {
    console.warn("X GIRL analytics unavailable:", error);
  });
}

function initializeXGirl() {
  initializeAuthentication();

  // Start video loading immediately.
  loadVideos();

  // Analytics runs separately and cannot block the gallery.
  initializeAnalytics();

  console.log("X GIRL homepage initialized.");
}

initializeXGirl();
