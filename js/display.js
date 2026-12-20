
/* =========================================
   X GIRL — PUBLIC VIDEO GALLERY
   Six videos per page
   Two columns × three rows
========================================= */

import { getVideos } from "./videos.js";

const VIDEOS_PER_PAGE = 6;

let allVideos = [];
let currentPage = 1;
let currentFilter = "all";

function getGallery() {
  return document.getElementById("videoGallery");
}

function getPagination() {
  return document.getElementById("xgirlPagination");
}

function getThumbnail(video) {
  return (
    video.thumbnailURL ||
    video.thumbnailUrl ||
    video.coverURL ||
    video.coverUrl ||
    video.thumbnail ||
    ""
  );
}

function getVideoId(video) {
  return video.id || video.key || "";
}

function createVideoCover(video) {
  const button = document.createElement("button");
  button.className = "video-cover";
  button.type = "button";
  button.setAttribute("aria-label", "Play video");

  const image = document.createElement("img");
  image.className = "video-thumbnail";
  image.alt = "Video cover";
  image.loading = "lazy";

  const thumbnail = getThumbnail(video);

  if (thumbnail) {
    image.src = thumbnail;
  } else {
    image.style.display = "none";
  }

  image.addEventListener("error", () => {
    image.style.display = "none";
  });

  const play = document.createElement("span");
  play.className = "video-play-icon";
  play.textContent = "▶";

  button.append(image, play);

  button.addEventListener("click", () => {
    const videoURL = video.embedURL || video.videoURL || video.url;

    if (!videoURL) {
      console.error("This video has no playable URL.");
      return;
    }

    document.dispatchEvent(
      new CustomEvent("xgirl:play-approved-video", {
        detail: {
          video,
          videoId: getVideoId(video),
          videoURL,
          embedURL: video.embedURL || videoURL
        }
      })
    );
  });

  return button;
}

function getFilteredVideos() {
  if (currentFilter === "popular") {
    return [...allVideos].sort(
      (a, b) => (Number(b.views) || 0) - (Number(a.views) || 0)
    );
  }

  if (currentFilter === "recent") {
    return [...allVideos].sort(
      (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
    );
  }

  return allVideos;
}

function renderPagination(totalPages) {
  const pagination = getPagination();
  if (!pagination) return;

  pagination.replaceChildren();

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
      renderVideos();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    pagination.appendChild(button);
  }
}

function renderVideos() {
  const gallery = getGallery();
  if (!gallery) return;

  gallery.replaceChildren();

  const videos = getFilteredVideos();
  const totalPages = Math.ceil(videos.length / VIDEOS_PER_PAGE);

  if (totalPages > 0 && currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start = (currentPage - 1) * VIDEOS_PER_PAGE;
  const pageVideos = videos.slice(start, start + VIDEOS_PER_PAGE);

  if (pageVideos.length === 0) {
    const message = document.createElement("p");
    message.textContent = "No published videos available yet.";
    gallery.appendChild(message);
  } else {
    pageVideos.forEach(video => {
      gallery.appendChild(createVideoCover(video));
    });
  }

  renderPagination(totalPages);
}

export async function displayVideos(videos = null) {
  const gallery = getGallery();
  if (!gallery) return;

  try {
    allVideos = Array.isArray(videos)
      ? videos
      : await getVideos();

    currentPage = 1;
    renderVideos();
  } catch (error) {
    console.error("X GIRL gallery error:", error);
    gallery.textContent = "Unable to load videos. Please try again.";
  }
}

export function setVideoFilter(filter = "all") {
  currentFilter = ["all", "popular", "recent"].includes(filter)
    ? filter
    : "all";

  currentPage = 1;
  renderVideos();
}

document.addEventListener("xgirl:content", event => {
  if (Array.isArray(event.detail?.videos)) {
    displayVideos(event.detail.videos);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  displayVideos();
});
