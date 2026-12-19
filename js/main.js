
/* =====================================
   X GIRL — MAIN WEBSITE CONTROLLER
   Gallery, Featured Videos, Player
===================================== */

import "./age-gate.js";
import "./ad-gate.js";
import "./player.js";
import "./premium.js";

import { monitorUser } from "./auth.js";
import { getVideos } from "./videos.js";
import { trackPageVisit } from "./analytics.js";
import { displayVideos } from "./display.js";

/* =====================================
   PAGE ELEMENTS AND SETTINGS
===================================== */

const videoGrid = document.getElementById("videoGrid");
const pagination = document.getElementById("xgirlPagination");
const featured = document.getElementById("featuredVideos");

const VIDEOS_PER_PAGE = 6;

let allVideos = [];
let currentPage = 1;
let activeFilter = "all";
let searchQuery = "";

/* =====================================
   HELPERS
===================================== */

function message(text) {
  if (videoGrid) {
    videoGrid.textContent = text;
  }
}

function safeText(value) {
  return typeof value === "string" ? value : "";
}

function getVideoURL(video) {
  return (
    video.videoURL ||
    video.videoUrl ||
    video.embedURL ||
    video.embedUrl ||
    ""
  );
}

function getThumbnail(video) {
  const candidates = [
    video.thumbnailURL,
    video.thumbnailUrl,
    video.coverURL,
    video.coverUrl,
    video.thumbnail
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;

    try {
      const url = new URL(candidate);

      if (
        url.protocol === "https:" ||
        url.protocol === "http:"
      ) {
        return url.href;
      }
    } catch {
      // Try another thumbnail field.
    }
  }

  return "";
}

function getViewCount(video) {
  const views = Number(video.views || 0);

  return Number.isFinite(views) && views >= 0
    ? views
    : 0;
}

function getCreatedTime(video) {
  const value = video.createdAt || 0;

  if (typeof value === "string" && !/^\d+$/.test(value)) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const timestamp = Number(value);

  return Number.isFinite(timestamp) ? timestamp : 0;
}

/* =====================================
   OPEN VIDEO
   Must match player.js event listener
===================================== */

function openVideo(video) {
  if (!video || typeof video !== "object") {
    console.error("X GIRL: Invalid video record.");
    return;
  }

  const videoURL = getVideoURL(video);

  if (!videoURL) {
    console.error("X GIRL: Video URL is missing.", video);
    alert("This video does not have a valid video link yet.");
    return;
  }

  document.dispatchEvent(
    new CustomEvent("xgirl:play-approved-video", {
      detail: {
        ...video,
        videoURL
      }
    })
  );
}

/* =====================================
   FILTER AND SEARCH VIDEOS
===================================== */

function filteredVideos() {
  let result = [...allVideos];

  if (searchQuery) {
    result = result.filter(video => {
      const searchableText = [
        video.title,
        video.description,
        video.category,
        video.creatorName
      ]
        .map(safeText)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(searchQuery);
    });
  }

  if (activeFilter === "popular") {
    result.sort(
      (a, b) => getViewCount(b) - getViewCount(a)
    );
  } else if (activeFilter === "recent") {
    result.sort(
      (a, b) => getCreatedTime(b) - getCreatedTime(a)
    );
  }

  return result;
}

/* =====================================
   FEATURED VIDEOS
===================================== */

function renderFeatured() {
  if (!featured) return;

  featured.replaceChildren();

  if (!allVideos.length) {
    featured.textContent =
      "No featured videos available yet.";
    return;
  }

  allVideos.slice(0, 8).forEach(video => {
    const item = document.createElement("button");

    item.type = "button";

    item.setAttribute(
      "aria-label",
      "Play featured video: " +
      (safeText(video.title) || "Video")
    );

    item.style.cssText = `
      flex:0 0 112px;
      background:transparent;
      border:0;
      color:white;
      text-align:center;
      padding:3px;
      cursor:pointer;
    `;

    const image = document.createElement("img");
    const thumbnail = getThumbnail(video);

    image.alt = safeText(video.title) || "Featured video";
    image.loading = "lazy";
    image.decoding = "async";

    image.style.cssText = `
      width:105px;
      height:105px;
      object-fit:cover;
      border-radius:50%;
      background:#292929;
    `;

    if (thumbnail) {
      image.src = thumbnail;

      image.addEventListener("error", () => {
        image.style.display = "none";
      }, { once: true });
    } else {
      image.style.display = "none";
    }

    const title = document.createElement("p");

    title.textContent =
      safeText(video.title) || "Video";

    title.style.cssText = `
      font-size:12px;
      overflow:hidden;
      text-overflow:ellipsis;
      white-space:nowrap;
      margin:6px 0;
    `;

    item.append(image, title);

    // Featured videos now use the same player event.
    item.addEventListener("click", () => {
      openVideo(video);
    });

    featured.appendChild(item);
  });
}

/* =====================================
   PAGINATION
===================================== */

function renderPagination(total) {
  if (!pagination) return;

  pagination.replaceChildren();

  const totalPages = Math.ceil(
    total / VIDEOS_PER_PAGE
  );

  if (totalPages <= 1) return;

  const previous = document.createElement("button");

  previous.type = "button";
  previous.textContent = "‹";
  previous.disabled = currentPage <= 1;
  previous.setAttribute("aria-label", "Previous page");

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderGallery();
    }
  });

  pagination.appendChild(previous);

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
      renderGallery();
    });

    pagination.appendChild(button);
  }

  const next = document.createElement("button");

  next.type = "button";
  next.textContent = "›";
  next.disabled = currentPage >= totalPages;
  next.setAttribute("aria-label", "Next page");

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderGallery();
    }
  });

  pagination.appendChild(next);
}

/* =====================================
   PUBLIC VIDEO GALLERY
===================================== */

function renderGallery() {
  if (!videoGrid) return;

  const videos = filteredVideos();

  if (!videos.length) {
    message("No videos found.");

    if (pagination) {
      pagination.replaceChildren();
    }

    return;
  }

  const totalPages = Math.ceil(
    videos.length / VIDEOS_PER_PAGE
  );

  currentPage = Math.min(
    Math.max(currentPage, 1),
    totalPages
  );

  const start = (currentPage - 1) * VIDEOS_PER_PAGE;

  const pageVideos = videos.slice(
    start,
    start + VIDEOS_PER_PAGE
  );

  displayVideos(pageVideos);

  renderPagination(videos.length);
}

/* =====================================
   LOAD PUBLISHED VIDEOS
===================================== */

async function loadVideos() {
  if (!videoGrid) {
    console.error("X GIRL: videoGrid element not found.");
    return;
  }

  message("Loading videos...");

  try {
    const videos = await getVideos();

    allVideos = Array.isArray(videos)
      ? videos.filter(video =>
          video &&
          typeof video === "object" &&
          !Array.isArray(video) &&
          !video.deleted &&
          video.status === "published"
        )
      : [];

    currentPage = 1;

    renderFeatured();
    renderGallery();

    console.log(
      "X GIRL: Successfully loaded published videos:",
      allVideos.length
    );

  } catch (error) {
    console.error("X GIRL video loading failed:", error);

    message(
      "Videos could not load. Please refresh and try again."
    );

    if (featured) {
      featured.textContent = "Featured videos unavailable.";
    }

    if (pagination) {
      pagination.replaceChildren();
    }
  }
}

/* =====================================
   SEARCH
===================================== */

function initializeSearch() {
  document.addEventListener(
    "xgirl:search-changed",
    event => {
      searchQuery = safeText(
        event.detail?.query
      ).toLowerCase().trim();

      currentPage = 1;
      renderGallery();
    }
  );
}

/* =====================================
   VIDEO FILTERS
===================================== */

function initializeFilters() {
  document.querySelectorAll("[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
      const selectedFilter = button.dataset.filter;

      if (
        !["all", "popular", "recent"].includes(selectedFilter)
      ) {
        return;
      }

      activeFilter = selectedFilter;
      currentPage = 1;

      document.querySelectorAll("[data-filter]").forEach(item => {
        item.classList.toggle(
          "active",
          item === button
        );
      });

      renderGallery();
    });
  });
}

/* =====================================
   AUTHENTICATION MONITORING
===================================== */

function initializeAuthentication() {
  try {
    monitorUser(
      user => {
        document.dispatchEvent(
          new CustomEvent("xgirl:authentication-changed", {
            detail: {
              signedIn: Boolean(user),
              user: user || null
            }
          })
        );
      },
      error => {
        console.error(
          "X GIRL authentication monitoring failed:",
          error
        );
      }
    );
  } catch (error) {
    console.error(
      "X GIRL authentication initialization failed:",
      error
    );
  }
}

/* =====================================
   PAGE ANALYTICS
===================================== */

function initializeAnalytics() {
  Promise.resolve()
    .then(() => trackPageVisit())
    .catch(error => {
      console.warn(
        "X GIRL page analytics unavailable:",
        error
      );
    });
}

/* =====================================
   START WEBSITE
===================================== */

initializeAuthentication();
initializeSearch();
initializeFilters();
initializeAnalytics();

loadVideos();
