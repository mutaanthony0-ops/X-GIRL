
import "./age-gate.js";
import "./ad-gate.js";
import "./player.js";
import "./premium.js";

import { monitorUser } from "./auth.js";
import { getVideos } from "./videos.js";
import { trackPageVisit } from "./analytics.js";
import { displayVideos } from "./display.js";

const videoGrid = document.getElementById("videoGrid");
const pagination = document.getElementById("xgirlPagination");
const featured = document.getElementById("featuredVideos");

const VIDEOS_PER_PAGE = 6;
let allVideos = [];
let currentPage = 1;
let activeFilter = "all";
let searchQuery = "";

function message(text) {
  if (videoGrid) videoGrid.textContent = text;
}

function filteredVideos() {
  let result = [...allVideos];

  if (searchQuery) {
    result = result.filter(video =>
      [
        video.title,
        video.description,
        video.category,
        video.creatorName
      ].join(" ").toLowerCase().includes(searchQuery)
    );
  }

  if (activeFilter === "popular") {
    result.sort((a, b) => (b.views || 0) - (a.views || 0));
  } else if (activeFilter === "recent") {
    result.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  return result;
}

function renderFeatured() {
  if (!featured) return;

  featured.replaceChildren();

  allVideos.slice(0, 8).forEach(video => {
    const item = document.createElement("button");
    item.type = "button";
    item.style.cssText =
      "flex:0 0 112px;background:transparent;border:0;color:white;text-align:center;";

    const image = document.createElement("img");
    image.src =
      video.thumbnailURL ||
      video.thumbnailUrl ||
      video.coverURL ||
      video.coverUrl ||
      "";
    image.alt = video.title || "Featured video";
    image.loading = "lazy";
    image.style.cssText =
      "width:105px;height:105px;object-fit:cover;border-radius:50%;background:#292929;";

    const title = document.createElement("p");
    title.textContent = video.title || "Video";
    title.style.cssText =
      "font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";

    item.append(image, title);
    item.addEventListener("click", () => {
      document.dispatchEvent(
        new CustomEvent("xgirl:open-video", { detail: video })
      );
    });

    featured.appendChild(item);
  });

  if (!allVideos.length) {
    featured.textContent = "No featured videos available yet.";
  }
}

function renderPagination(total) {
  if (!pagination) return;

  pagination.replaceChildren();

  const pages = Math.ceil(total / VIDEOS_PER_PAGE);

  for (let page = 1; page <= pages; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(page);

    if (page === currentPage) button.classList.add("active");

    button.addEventListener("click", () => {
      currentPage = page;
      renderGallery();
    });

    pagination.appendChild(button);
  }
}

function renderGallery() {
  if (!videoGrid) return;

  const videos = filteredVideos();

  if (!videos.length) {
    message("No videos found.");
    if (pagination) pagination.replaceChildren();
    return;
  }

  const start = (currentPage - 1) * VIDEOS_PER_PAGE;
  displayVideos(videos.slice(start, start + VIDEOS_PER_PAGE));
  renderPagination(videos.length);
}

async function loadVideos() {
  if (!videoGrid) {
    console.error("X GIRL: videoGrid element not found.");
    return;
  }

  message("Loading videos...");

  try {
    const videos = await getVideos();

    allVideos = Array.isArray(videos) ? videos : [];
    currentPage = 1;

    renderFeatured();
    renderGallery();

    console.log("X GIRL: Loaded videos:", allVideos.length);
  } catch (error) {
    console.error("X GIRL video loading failed:", error);
    message("Videos could not load. Please try again.");
  }
}

function initializeSearch() {
  document.addEventListener("xgirl:search-changed", event => {
    searchQuery = String(event.detail?.query || "").toLowerCase().trim();
    currentPage = 1;
    renderGallery();
  });
}

function initializeFilters() {
  document.querySelectorAll("[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";
      currentPage = 1;

      document.querySelectorAll("[data-filter]").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      renderGallery();
    });
  });
}

function initializeAuthentication() {
  try {
    monitorUser(user => {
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
    console.error("Authentication error:", error);
  }
}

function initializeAnalytics() {
  trackPageVisit().catch(error => {
    console.warn("Analytics unavailable:", error);
  });
}

initializeAuthentication();
initializeSearch();
initializeFilters();
loadVideos();
initializeAnalytics();
