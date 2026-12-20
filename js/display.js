
/* =========================================
   X GIRL — PUBLIC VIDEO GALLERY
   Connected to videos.js
   Automatic video covers
   Six videos per page
========================================= */

import { getVideos } from "./videos.js";

const VIDEOS_PER_PAGE = 6;

let allVideos = [];
let currentVideos = [];
let currentPage = 1;
let currentFilter = "all";

const gallery = document.getElementById("videoGallery");
const pagination = document.getElementById("xgirlPagination");

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function filterVideos() {
  if (currentFilter === "popular") {
    currentVideos = [...allVideos].sort(
      (a, b) => (Number(b.views) || 0) - (Number(a.views) || 0)
    );
  } else if (currentFilter === "recent") {
    currentVideos = [...allVideos].sort(
      (a, b) => (Number(b.createdAt) || 0) -
               (Number(a.createdAt) || 0)
    );
  } else {
    currentVideos = [...allVideos];
  }

  currentPage = 1;
  renderVideos();
}

function createVideoCover(video) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "video-cover";
  button.setAttribute("aria-label", `Play ${video.title || "video"}`);

  const image = document.createElement("img");
  image.className = "video-thumbnail";
  image.alt = video.title || "Video cover";
  image.loading = "lazy";

  const coverURL = video.thumbnailURL || "";

  if (coverURL) {
    image.src = coverURL;
  } else {
    image.hidden = true;
  }

  image.onerror = () => {
    image.hidden = true;
  };

  const overlay = document.createElement("span");
  overlay.className = "video-play-icon";
  overlay.textContent = "▶";

  button.append(image, overlay);

  button.addEventListener("click", () => {
    document.dispatchEvent(
      new CustomEvent("xgirl:play-approved-video", {
        detail: {
          video,
          videoId: video.id,
          videoURL: video.videoURL,
          embedURL: video.embedURL
        }
      })
    );
  });

  return button;
}

function renderVideos() {
  if (!gallery) {
    console.error("X GIRL: videoGallery element not found.");
    return;
  }

  gallery.replaceChildren();

  const start = (currentPage - 1) * VIDEOS_PER_PAGE;
  const pageVideos = currentVideos.slice(
    start,
    start + VIDEOS_PER_PAGE
  );

  if (!pageVideos.length) {
    gallery.innerHTML =
      '<p class="gallery-empty">No videos available.</p>';
  } else {
    pageVideos.forEach(video => {
      gallery.appendChild(createVideoCover(video));
    });
  }

  renderPagination();
}

function renderPagination() {
  if (!pagination) return;

  pagination.replaceChildren();

  const totalPages = Math.ceil(
    currentVideos.length / VIDEOS_PER_PAGE
  );

  if (totalPages <= 1) return;

  const previous = document.createElement("button");
  previous.type = "button";
  previous.textContent = "Previous";
  previous.disabled = currentPage === 1;

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderVideos();
    }
  });

  pagination.appendChild(previous);

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(page);
    button.className = page === currentPage ? "active" : "";

    button.addEventListener("click", () => {
      currentPage = page;
      renderVideos();
    });

    pagination.appendChild(button);
  }

  const next = document.createElement("button");
  next.type = "button";
  next.textContent = "Next";
  next.disabled = currentPage === totalPages;

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderVideos();
    }
  });

  pagination.appendChild(next);
}

export async function displayVideos(videos = null) {
  try {
    allVideos = Array.isArray(videos)
      ? videos
      : await getVideos();

    filterVideos();
  } catch (error) {
    console.error("X GIRL gallery error:", error);

    if (gallery) {
      gallery.textContent = "Unable to load videos.";
    }
  }
}

export function setVideoFilter(filter = "all") {
  if (!["all", "popular", "recent"].includes(filter)) {
    filter = "all";
  }

  currentFilter = filter;
  filterVideos();
}

window.addEventListener("xgirl:content", event => {
  const videos = event.detail?.videos;

  if (Array.isArray(videos)) {
    displayVideos(videos);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  displayVideos();
});
