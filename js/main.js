
import "./age-gate.js";
import "./display.js";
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
  if (videoGrid) {
    videoGrid.textContent = message;
  }
}

function renderPagination() {
  if (!pagination) return;

  pagination.replaceChildren();

  const totalPages = Math.ceil(allVideos.length / VIDEOS_PER_PAGE);

  if (totalPages <= 1) return;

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
  const pageVideos = allVideos.slice(
    start,
    start + VIDEOS_PER_PAGE
  );

  if (!pageVideos.length) {
    showMessage("No videos available yet.");
    if (pagination) pagination.replaceChildren();
    return;
  }

  displayVideos(pageVideos);
  renderPagination();
}

async function loadVideos() {
  if (!videoGrid) {
    console.error("The videoGrid element is missing from index.html.");
    return;
  }

  showMessage("Loading videos...");

  try {
    const videos = await getVideos();

    allVideos = Array.isArray(videos) ? videos : [];
    currentPage = 1;

    if (allVideos.length === 0) {
      showMessage("No published videos available yet.");
      if (pagination) pagination.replaceChildren();
      return;
    }

    renderCurrentPage();

  } catch (error) {
    console.error("X GIRL video loading error:", error);
    showMessage("Videos could not load. Please try again later.");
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

async function initializeAnalytics() {
  try {
    await trackPageVisit();
  } catch (error) {
    console.warn("Page analytics unavailable:", error);
  }
}

async function initializeXGirl() {
  initializeAuthentication();

  await initializeAnalytics();

  await loadVideos();

  console.log("X GIRL homepage initialized.");
}

initializeXGirl();
