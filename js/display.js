
/* =====================================
   X GIRL — VIDEO GALLERY DISPLAY
   Connects gallery directly to player.js
===================================== */

function getThumbnail(video) {
  const candidates = [
    video.thumbnailURL,
    video.thumbnailUrl,
    video.coverURL,
    video.coverUrl,
    video.thumbnail
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== "string" || !candidate.trim()) {
      continue;
    }

    try {
      const url = new URL(candidate.trim());

      if (url.protocol === "https:" || url.protocol === "http:") {
        return url.href;
      }
    } catch {
      // Try the next available thumbnail field.
    }
  }

  return "";
}

function openVideo(video) {
  if (!video || typeof video !== "object") {
    console.error("X GIRL: Invalid video record.");
    return;
  }

  const videoURL =
    video.videoURL ||
    video.videoUrl ||
    video.embedURL ||
    video.embedUrl ||
    "";

  if (!videoURL) {
    console.error("X GIRL: Video URL is missing.", video);
    return;
  }

  // This is the exact event listened for by player.js.
  document.dispatchEvent(
    new CustomEvent("xgirl:play-approved-video", {
      detail: {
        ...video,
        videoURL
      }
    })
  );
}

export function displayVideos(videos = []) {
  const grid = document.getElementById("videoGrid");

  if (!grid) {
    console.error("X GIRL: Video grid not found.");
    return;
  }

  grid.replaceChildren();

  // Two columns and up to three rows per page.
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
  grid.style.gap = "8px";
  grid.style.padding = "5px";
  grid.style.width = "100%";

  if (!Array.isArray(videos) || videos.length === 0) {
    const empty = document.createElement("p");

    empty.textContent = "No videos available yet.";
    empty.style.cssText = `
      grid-column:1/-1;
      text-align:center;
      color:#aaa;
      padding:30px 10px;
    `;

    grid.appendChild(empty);
    return;
  }

  videos.slice(0, 6).forEach(video => {
    if (!video || typeof video !== "object") return;

    const cover = document.createElement("button");

    cover.type = "button";
    cover.setAttribute(
      "aria-label",
      "Play video: " + (video.title || "Untitled video")
    );

    cover.style.cssText = `
      display:block;
      position:relative;
      width:100%;
      min-width:0;
      padding:0;
      margin:0;
      border:1px solid #292929;
      border-radius:5px;
      background:#151515;
      cursor:pointer;
      overflow:hidden;
      text-align:left;
    `;

    const image = document.createElement("img");
    const placeholder = document.createElement("div");

    const thumbnail = getThumbnail(video);

    image.alt = video.title || "Video cover";
    image.loading = "lazy";
    image.decoding = "async";

    image.style.cssText = `
      display:${thumbnail ? "block" : "none"};
      width:100%;
      aspect-ratio:16/10;
      object-fit:cover;
      background:#191919;
    `;

    placeholder.textContent = "X GIRL";

    placeholder.style.cssText = `
      display:${thumbnail ? "none" : "flex"};
      width:100%;
      aspect-ratio:16/10;
      align-items:center;
      justify-content:center;
      background:#191919;
      color:#777;
      font-size:18px;
      font-weight:bold;
      letter-spacing:3px;
    `;

    if (thumbnail) {
      image.src = thumbnail;

      image.addEventListener("error", () => {
        image.style.display = "none";
        placeholder.style.display = "flex";
        image.removeAttribute("src");
      }, { once: true });
    }

    const title = document.createElement("div");

    title.textContent = video.title || "Untitled video";

    title.style.cssText = `
      padding:7px;
      color:#fff;
      font-size:12px;
      font-weight:600;
      line-height:1.4;
      overflow:hidden;
      display:-webkit-box;
      -webkit-line-clamp:2;
      -webkit-box-orient:vertical;
    `;

    cover.append(image, placeholder, title);

    cover.addEventListener("click", () => {
      openVideo(video);
    });

    grid.appendChild(cover);
  });
}

export const renderVideos = displayVideos;
