import { getVideos } from "./videos.js";

// X GIRL VIDEO COVER DISPLAY

const STYLE_ID = "xgirl-video-cover-styles";

function addCoverStyles() {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;

  style.textContent = `
    #videoGrid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      width: 100%;
      margin: 16px 0;
    }

    .xgirl-cover-item {
      min-width: 0;
      cursor: pointer;
      overflow: hidden;
      border-radius: 12px;
      background: #171717;
      color: #fff;
      transition: transform .2s ease;
    }

    .xgirl-cover-item:active {
      transform: scale(.97);
    }

    .xgirl-cover-image {
      width: 100%;
      aspect-ratio: 16 / 10;
      display: block;
      object-fit: cover;
      background: #292929;
    }

    .xgirl-cover-placeholder {
      width: 100%;
      aspect-ratio: 16 / 10;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #251323, #090909);
      color: #ec4899;
      font-size: 38px;
    }

    .xgirl-cover-title {
      padding: 10px;
      font-size: 14px;
      line-height: 1.4;
      font-weight: 600;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .xgirl-cover-empty {
      grid-column: 1 / -1;
      padding: 35px 15px;
      text-align: center;
      color: #aaa;
      background: #171717;
      border-radius: 12px;
    }

    @media (min-width: 700px) {
      #videoGrid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 18px;
      }
    }
  `;

  document.head.appendChild(style);
}

function getThumbnail(video) {
  return (
    video.thumbnailURL ||
    video.thumbnailUrl ||
    video.thumbnail ||
    video.coverURL ||
    video.coverUrl ||
    video.cover ||
    video.poster ||
    video.imageURL ||
    video.imageUrl ||
    ""
  );
}

function openVideo(video) {
  const eventDetail = {
    ...video,
    video: video
  };

  document.dispatchEvent(
    new CustomEvent("xgirl:open-video", {
      detail: eventDetail
    })
  );
}

function createCover(video) {
  const item = document.createElement("article");
  item.className = "xgirl-cover-item";
  item.setAttribute("role", "button");
  item.setAttribute("tabindex", "0");
  item.setAttribute("aria-label", "Watch " + (video.title || "video"));

  const thumbnail = getThumbnail(video);

  if (thumbnail) {
    const image = document.createElement("img");
    image.className = "xgirl-cover-image";
    image.src = thumbnail;
    image.alt = video.title || "Video cover";
    image.loading = "lazy";

    image.onerror = () => {
      const placeholder = document.createElement("div");
      placeholder.className = "xgirl-cover-placeholder";
      placeholder.textContent = "▶";
      image.replaceWith(placeholder);
    };

    item.appendChild(image);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "xgirl-cover-placeholder";
    placeholder.textContent = "▶";
    item.appendChild(placeholder);
  }

  const title = document.createElement("div");
  title.className = "xgirl-cover-title";
  title.textContent = video.title || "Untitled video";

  item.appendChild(title);

  item.addEventListener("click", () => {
    openVideo(video);
  });

  item.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openVideo(video);
    }
  });

  return item;
}

// DISPLAY VIDEO COVERS
export async function displayVideos(videoList) {
  const grid = document.getElementById("videoGrid");

  if (!grid) {
    console.error("X GIRL: videoGrid element was not found.");
    return;
  }

  addCoverStyles();

  grid.replaceChildren();

  try {
    const videos = Array.isArray(videoList)
      ? videoList
      : await getVideos();

    if (!videos.length) {
      const empty = document.createElement("div");
      empty.className = "xgirl-cover-empty";
      empty.textContent = "No videos available yet. Please check again later.";
      grid.appendChild(empty);
      return;
    }

    videos.forEach(video => {
      grid.appendChild(createCover(video));
    });

  } catch (error) {
    console.error("X GIRL video loading error:", error);

    const message = document.createElement("div");
    message.className = "xgirl-cover-empty";
    message.textContent = "Videos could not load. Please refresh the page.";

    grid.appendChild(message);
  }
}

// ALTERNATE FUNCTION NAME
export const renderVideos = displayVideos;

// LOAD COVERS WHEN THE PAGE IS READY
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    displayVideos();
  }, { once: true });
} else {
  displayVideos();
      }
