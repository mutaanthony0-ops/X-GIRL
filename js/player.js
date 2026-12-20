
/* =========================================
   X GIRL — VIDEO PLAYER
   DoodStream embed playback
   Internal player modal
========================================= */

import { recordVideoView } from "./videos.js";

const HOSTS = new Set([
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

function getEmbedURL(input) {
  try {
    const url = new URL(input);

    if (url.protocol !== "https:") return null;

    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (!HOSTS.has(host)) return null;

    const match = url.pathname.match(/^\/(?:e|d)\/([a-zA-Z0-9]+)\/?$/);

    if (!match) return null;

    return `https://${host}/e/${match[1]}`;
  } catch {
    return null;
  }
}

function createPlayer() {
  if (playerOverlay) return;

  const overlay = document.createElement("div");
  overlay.id = "xgirlPlayerOverlay";

  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "99999",
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(0,0,0,.96)",
    padding: "12px"
  });

  const panel = document.createElement("div");

  Object.assign(panel.style, {
    position: "relative",
    width: "100%",
    maxWidth: "1000px",
    background: "#000"
  });

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "✕";
  close.setAttribute("aria-label", "Close video");

  Object.assign(close.style, {
    position: "absolute",
    top: "-42px",
    right: "0",
    background: "#e50914",
    color: "#fff",
    border: "0",
    borderRadius: "4px",
    padding: "10px 15px",
    fontSize: "17px",
    cursor: "pointer"
  });

  const frame = document.createElement("iframe");
  frame.id = "xgirlPlayerFrame";
  frame.title = "X GIRL video player";
  frame.allow = "autoplay; fullscreen; picture-in-picture";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";

  Object.assign(frame.style, {
    display: "block",
    width: "100%",
    aspectRatio: "16 / 9",
    border: "0",
    background: "#000"
  });

  close.addEventListener("click", closePlayer);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closePlayer();
  });

  panel.append(close, frame);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  playerOverlay = overlay;
}

export async function openVideo(video, videoId = null, videoURL = null) {
  const source = videoURL || video?.embedURL || video?.videoURL || video?.url;
  const embedURL = getEmbedURL(source);

  if (!embedURL) {
    console.error("Unsupported or invalid DoodStream video URL.");
    return;
  }

  createPlayer();

  const frame = document.getElementById("xgirlPlayerFrame");

  currentVideoId = videoId || video?.id || null;

  frame.src = embedURL;
  playerOverlay.style.display = "flex";

  document.body.style.overflow = "hidden";

  if (currentVideoId) {
    try {
      await recordVideoView(currentVideoId);
    } catch (error) {
      console.error("Could not record video view:", error);
    }
  }
}

export function closePlayer() {
  if (!playerOverlay) return;

  const frame = document.getElementById("xgirlPlayerFrame");

  frame.src = "about:blank";
  playerOverlay.style.display = "none";
  document.body.style.overflow = "";

  currentVideoId = null;
}

document.addEventListener("xgirl:play-approved-video", event => {
  const detail = event.detail || {};

  openVideo(
    detail.video || {},
    detail.videoId,
    detail.embedURL || detail.videoURL
  );
});

document.addEventListener("xgirl:open-video", event => {
  const detail = event.detail || {};

  openVideo(
    detail.video || {},
    detail.videoId,
    detail.embedURL || detail.videoURL
  );
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closePlayer();
  }
});

console.log("X GIRL internal video player initialized.");
