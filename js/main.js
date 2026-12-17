// X GIRL — MAIN WEBSITE CONTROLLER

import "./age-gate.js";
import { displayVideos } from "./display.js";
import "./ad-gate.js";
import "./player-init.js";
import "./premium.js";
import "./partnership-display.js";

import { monitorUser } from "./auth.js";
import { getVideos } from "./videos.js";
import { getPartnerships } from "./partnerships.js";
import { trackPageVisit } from "./analytics.js";

const VIDEOS_PER_PAGE = 6;

let allVideos = [];
let currentPage = 1;

function createPagination(totalPages) {
  let pagination = document.getElementById("xgirlPagination");

  if (!pagination) {
    pagination = document.createElement("div");
    pagination.id = "xgirlPagination";

    const videoGrid = document.getElementById("videoGrid");

    if (videoGrid) {
      videoGrid.insertAdjacentElement("afterend", pagination);
    }
  }

  if (!pagination) return;

  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  Object.assign(pagination.style, {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "18px",
    margin: "25px 0",
    flexWrap: "wrap"
  });

  const buttonStyle = `
    background:#e94b9a;
    color:white;
    border:0;
    border-radius:6px;
    padding:11px 18px;
    font-weight:bold;
    cursor:pointer;
  `;

  const previous = document.createElement("button");
  previous.textContent = "PREVIOUS";
  previous.style.cssText = buttonStyle;
  previous.disabled = currentPage === 1;

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      showVideoPage();
      document.getElementById("videoGrid")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  });

  const pageLabel = document.createElement("span");
  pageLabel.textContent = `PAGE ${currentPage} OF ${totalPages}`;
  pageLabel.style.color = "#ffffff";

  const next = document.createElement("button");
  next.textContent = "NEXT";
  next.style.cssText = buttonStyle;
  next.disabled = currentPage === totalPages;

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      showVideoPage();
      document.getElementById("videoGrid")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  });

  pagination.append(previous, pageLabel, next);
}

function showVideoPage() {
  const start = (currentPage - 1) * VIDEOS_PER_PAGE;
  const pageVideos = allVideos.slice(
    start,
    start + VIDEOS_PER_PAGE
  );

  displayVideos(pageVideos);

  const totalPages = Math.ceil(
    allVideos.length / VIDEOS_PER_PAGE
  );

  createPagination(totalPages);
}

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

    const videoGrid = document.getElementById("videoGrid");

    if (videoGrid) {
      videoGrid.innerHTML = "<p>Loading videos...</p>";
    }

    const [videos, partnerships] = await Promise.all([
      getVideos(),
      getPartnerships()
    ]);

    allVideos = Array.isArray(videos) ? videos : [];
    currentPage = 1;

    showVideoPage();

    window.dispatchEvent(
      new CustomEvent("xgirl:content", {
        detail: {
          videos: allVideos,
          partnerships
        }
      })
    );

  } catch (error) {
    console.error("X GIRL initialization error:", error);

    const videoGrid = document.getElementById("videoGrid");

    if (videoGrid) {
      videoGrid.innerHTML =
        '<p style="color:#ff7777;">Unable to load videos. Please refresh and try again.</p>';
    }
  }
}

initializeXGirl();
