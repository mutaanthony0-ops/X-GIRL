
/* =========================================
   X GIRL — DOODSTREAM VIDEO PLAYER
   Uses the embed URL prepared by videos.js
========================================= */

import { recordVideoView } from "./videos.js";

let playerOverlay = null;
let currentVideoId = null;
let keyHandler = null;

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

function isDoodStreamHost(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");

  return [...DOODSTREAM_HOSTS].some(domain =>
    host === domain || host.endsWith("." + domain)
  );
}

export function getDoodStreamEmbedUrl(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("The video link is missing.");
  }

  let url;

  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("The video link is invalid.");
  }

  if (url.protocol !== "https:") {
    throw new Error("The video link must use HTTPS.");
  }

  if (url.username || url.password || url.port) {
    throw new Error("This video link format is not supported.");
  }

  if (!isDoodStreamHost(url.hostname)) {
    throw new Error("This is not an approved DoodStream link.");
  }

  const match = url.pathname.match(
    /^\/(e|d)\/([a-zA-Z0-9_-]+)\/?$/i
  );

  if (!match) {
    throw new Error("Unsupported DoodStream video link format.");
  }

  const fileCode = match[2];

  url.pathname = `/e/${fileCode}`;
  url.search = "";
  url.hash = "";

  return url.href;
}

function closePlayer() {
  if (!playerOverlay) return;

  if (keyHandler) {
    document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }

  playerOverlay.remove();
  playerOverlay = null;
  currentVideoId = null;

  document.body.style.overflow = "";
}

function showPlayerError(message) {
  const error = document.createElement("div");

  error.style.cssText = `
    color:#fff;
    background:#191919;
    padding:22px;
    text-align:center;
    border-radius:8px;
    line-height:1.6;
  `;

  error.textContent = message;

  return error;
}

function openPlayer(video) {
  if (!video || typeof video !== "object") {
    console.error("X GIRL: Missing video information.");
    return;
  }

  closePlayer();

  const videoId =
    video.id ||
    video.videoId ||
    video.key ||
    null;

  /*
    IMPORTANT:
    Use the prepared embedURL first.
    Only fall back to the original videoURL
    when no embedURL is available.
  */

  const videoLink =
    video.embedURL ||
    video.embedUrl ||
    video.videoURL ||
    video.videoUrl ||
    "";

  let embedUrl;

  try {
    embedUrl = getDoodStreamEmbedUrl(videoLink);
  } catch (error) {
    console.error("X GIRL video error:", error);

    playerOverlay = document.createElement("div");
    playerOverlay.style.cssText = `
      position:fixed;
      inset:0;
      z-index:999999;
      background:rgba(0,0,0,.96);
      display:flex;
      align-items:center;
      justify-content:center;
      padding:20px;
    `;

    const panel = document.createElement("div");
    panel.style.cssText = `
      width:min(500px,100%);
      color:white;
      text-align:center;
      font-family:Arial,sans-serif;
    `;

    panel.appendChild(showPlayerError(error.message));

    const closeButton = document.createElement("button");
    closeButton.textContent = "CLOSE";
    closeButton.style.cssText = `
      margin-top:18px;
      padding:12px 28px;
      border:0;
      border-radius:5px;
      background:#e50914;
      color:white;
      font-weight:bold;
      cursor:pointer;
    `;
    closeButton.addEventListener("click", closePlayer);

    panel.appendChild(closeButton);
    playerOverlay.appendChild(panel);
    document.body.appendChild(playerOverlay);

    return;
  }

  currentVideoId = videoId;

  playerOverlay = document.createElement("div");
  playerOverlay.id = "xgirlPlayerOverlay";
  playerOverlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:999999;
    background:rgba(0,0,0,.97);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:12px;
  `;

  const container = document.createElement("div");
  container.style.cssText = `
    position:relative;
    width:min(1100px,100%);
    background:#000;
    border-radius:8px;
    overflow:hidden;
    box-shadow:0 10px 40px rgba(0,0,0,.7);
  `;

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Close video player");
  closeButton.style.cssText = `
    position:absolute;
    top:8px;
    right:10px;
    z-index:5;
    width:42px;
    height:42px;
    border:0;
    border-radius:50%;
    background:rgba(0,0,0,.8);
    color:#fff;
    font-size:32px;
    line-height:1;
    cursor:pointer;
  `;

  closeButton.addEventListener("click", closePlayer);

  const frameWrapper = document.createElement("div");
  frameWrapper.style.cssText = `
    width:100%;
    aspect-ratio:16 / 9;
    background:#000;
  `;

  const iframe = document.createElement("iframe");
  iframe.src = embedUrl;
  iframe.title = video.title || "X GIRL video";
  iframe.style.cssText = `
    display:block;
    width:100%;
    height:100%;
    border:0;
    background:#000;
  `;

  iframe.allow =
    "autoplay; fullscreen; encrypted-media; picture-in-picture";

  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";

  frameWrapper.appendChild(iframe);

  const fallback = document.createElement("div");
  fallback.style.cssText = `
    padding:12px;
    text-align:center;
    background:#111;
    color:#aaa;
    font:13px Arial,sans-serif;
  `;

  fallback.textContent =
    "If playback is unavailable, open the video on its hosting platform.";

  const externalLink = document.createElement("a");
  externalLink.href = embedUrl;
  externalLink.target = "_blank";
  externalLink.rel = "noopener noreferrer";
  externalLink.textContent = "OPEN VIDEO HOST";
  externalLink.style.cssText = `
    display:inline-block;
    margin:8px;
    color:#fff;
    font-weight:bold;
    text-decoration:underline;
  `;

  fallback.appendChild(document.createElement("br"));
  fallback.appendChild(externalLink);

  container.appendChild(closeButton);
  container.appendChild(frameWrapper);
  container.appendChild(fallback);

  playerOverlay.appendChild(container);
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

  if (currentVideoId) {
    Promise.resolve(recordVideoView(currentVideoId)).catch(error => {
      console.warn("X GIRL: View count could not be recorded.", error);
    });
  }
}

document.addEventListener("xgirl:play-approved-video", event => {
  openPlayer(event.detail);
});

export {
  openPlayer,
  closePlayer
};
