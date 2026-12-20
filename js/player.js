
/* =========================================
   X GIRL — VIDEO PLAYER
   DoodStream support
   No external-host button or fallback box
========================================= */

import { recordVideoView } from "./videos.js";

const DOODSTREAM_HOSTS = new Set([
  "doodstream.com",
  "dood.stream",
  "dood.to",
  "dood.la",
  "dood.so",
  "dood.li",
  "dood.wf",
  "dood.re",
  "dood.watch",
  "dood.pm",
  "dood.work",
  "ds2play.com",
  "d000d.com",
  "d0o0d.com",
  "dooood.com"
]);

let playerOverlay = null;
let currentVideoId = null;
let keyHandler = null;

/* =========================================
   PREPARE VIDEO EMBED URL
========================================= */

function getDoodStreamEmbedUrl(value) {
  const raw = String(value || "").trim();

  if (!raw) {
    throw new Error("Video link is missing.");
  }

  const url = new URL(raw);

  if (url.protocol !== "https:") {
    throw new Error("Video link must use HTTPS.");
  }

  const host = url.hostname.replace(/^www\./i, "").toLowerCase();

  if (DOODSTREAM_HOSTS.has(host)) {
    const match = url.pathname.match(/^\/(?:d|e)\/([^/?#]+)/i);

    if (!match) {
      throw new Error("Unsupported DoodStream video link.");
    }

    return `https://${host}/e/${match[1]}`;
  }

  // Other providers retain their original HTTPS embed URL.
  return url.href;
}

/* =========================================
   CLOSE PLAYER
========================================= */

export function closePlayer() {
  if (keyHandler) {
    document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }

  if (playerOverlay) {
    const frame = playerOverlay.querySelector("iframe");

    if (frame) {
      frame.src = "about:blank";
    }

    playerOverlay.remove();
    playerOverlay = null;
  }

  document.body.style.overflow = "";
  currentVideoId = null;
}

/* =========================================
   OPEN PLAYER
========================================= */

export function openPlayer(video) {
  if (!video || typeof video !== "object") return;

  const videoId = video.id || video.videoId || "";
  const videoURL = video.embedURL || video.videoURL ||
                   video.fileURL || video.url || "";

  if (!videoURL) {
    alert("This video has no playable link.");
    return;
  }

  let embedURL;

  try {
    embedURL = getDoodStreamEmbedUrl(videoURL);
  } catch (error) {
    alert(error.message || "Invalid video link.");
    return;
  }

  closePlayer();

  currentVideoId = videoId;

  playerOverlay = document.createElement("div");
  playerOverlay.className = "xgirl-player-overlay";

  playerOverlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:999999;
    background:rgba(0,0,0,.97);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:16px;
  `;

  const panel = document.createElement("div");

  panel.style.cssText = `
    width:100%;
    max-width:1000px;
    position:relative;
    background:#000;
    border-radius:12px;
    overflow:hidden;
  `;

  const header = document.createElement("div");

  header.style.cssText = `
    min-height:58px;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    padding:10px 16px;
    background:#171717;
    color:#fff;
    font-size:16px;
    font-weight:600;
  `;

  const title = document.createElement("span");
  title.textContent = video.title || "X GIRL Video";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "✕";
  closeButton.setAttribute("aria-label", "Close video");

  closeButton.style.cssText = `
    width:42px;
    height:42px;
    border:0;
    border-radius:50%;
    background:#000;
    color:#fff;
    font-size:26px;
    cursor:pointer;
    flex-shrink:0;
  `;

  closeButton.addEventListener("click", closePlayer);

  header.append(title, closeButton);

  const media = document.createElement("div");

  media.style.cssText = `
    width:100%;
    aspect-ratio:16/9;
    background:#000;
    position:relative;
  `;

  const frame = document.createElement("iframe");

  frame.src = embedURL;
  frame.title = video.title || "X GIRL Video Player";
  frame.allow = "autoplay; fullscreen; picture-in-picture";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";

  frame.style.cssText = `
    position:absolute;
    inset:0;
    width:100%;
    height:100%;
    border:0;
    background:#000;
  `;

  media.appendChild(frame);
  panel.append(header, media);
  playerOverlay.appendChild(panel);
  document.body.appendChild(playerOverlay);

  document.body.style.overflow = "hidden";

  playerOverlay.addEventListener("click", event => {
    if (event.target === playerOverlay) {
      closePlayer();
    }
  });

  keyHandler = event => {
    if (event.key === "Escape") {
      closePlayer();
    }
  };

  document.addEventListener("keydown", keyHandler);

  if (videoId) {
    currentVideoId = videoId;

    Promise.resolve(recordVideoView(videoId)).catch(error => {
      console.warn("Video view could not be recorded:", error);
    });
  }
}

/* =========================================
   PLAYER EVENTS
========================================= */

document.addEventListener("xgirl:play-approved-video", event => {
  openPlayer(event.detail?.video || event.detail);
});

document.addEventListener("xgirl:open-video", event => {
  openPlayer(event.detail?.video || event.detail);
});
