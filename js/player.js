
/* =====================================
   X GIRL — DOODSTREAM VIDEO PLAYER
   Main video hosting: DoodStream ONLY
   Partnership domains are NOT video hosts.
===================================== */

import { recordVideoView } from "./videos.js";

let playerOverlay = null;
let currentVideoId = null;
let keyHandler = null;

// DoodStream domains only.
// Partnership websites and unrelated video hosts are excluded.
const DOODSTREAM_HOSTS = new Set([
  "doodstream.com",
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

function getDoodStreamEmbedUrl(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("A DoodStream video link is required.");
  }

  let url;

  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("The video link is not a valid URL.");
  }

  if (url.protocol !== "https:") {
    throw new Error("DoodStream links must use HTTPS.");
  }

  const hostname = url.hostname.toLowerCase();

  if (!DOODSTREAM_HOSTS.has(hostname)) {
    throw new Error(
      "This is not an approved DoodStream video link."
    );
  }

  // Accept only DoodStream embed or download link formats.
  const match = url.pathname.match(/^\/(e|d)\/([a-zA-Z0-9_-]+)\/?$/);

  if (!match) {
    throw new Error("The DoodStream link format is not supported.");
  }

  const fileCode = match[2];

  // Always use the provider's embed-player path.
  return `https://${hostname}/e/${fileCode}`;
}

function createElement(tag, styles = {}) {
  const element = document.createElement(tag);
  Object.assign(element.style, styles);
  return element;
}

function closePlayer() {
  if (playerOverlay) {
    const frame = playerOverlay.querySelector("iframe");

    if (frame) {
      frame.src = "about:blank";
    }

    playerOverlay.remove();
    playerOverlay = null;
  }

  currentVideoId = null;

  if (keyHandler) {
    document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }
}

function openPlayer(video) {
  if (!video || typeof video !== "object") {
    alert("This video is unavailable.");
    return;
  }

  if (video.status && video.status !== "published") {
    alert("This video is not currently available.");
    return;
  }

  // Reject an explicitly different provider.
  const provider = String(
    video.hostProvider || video.provider || ""
  ).trim().toLowerCase();

  if (
    provider &&
    provider !== "doodstream" &&
    provider !== "dood stream"
  ) {
    alert("This video is not hosted by DoodStream.");
    return;
  }

  const videoURL = video.videoURL || video.videoUrl || "";

  let embedUrl;

  try {
    embedUrl = getDoodStreamEmbedUrl(videoURL);
  } catch (error) {
    console.error("X GIRL DoodStream link error:", error);
    alert(error.message || "Unable to open this DoodStream video.");
    return;
  }

  closePlayer();

  const videoId = String(video.id || video.videoId || "");

  currentVideoId = videoId;

  // Main overlay
  playerOverlay = createElement("div", {
    position: "fixed",
    inset: "0",
    zIndex: "999999",
    background: "rgba(0,0,0,0.97)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px",
    boxSizing: "border-box",
    overflowY: "auto"
  });

  const container = createElement("div", {
    width: "100%",
    maxWidth: "1000px",
    maxHeight: "100%",
    background: "#111",
    padding: "12px",
    borderRadius: "10px",
    boxSizing: "border-box",
    overflowY: "auto"
  });

  const header = createElement("div", {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "12px"
  });

  const title = createElement("div", {
    color: "#fff",
    fontSize: "16px",
    fontWeight: "bold",
    overflowWrap: "anywhere",
    flex: "1"
  });

  title.textContent = video.title || "X GIRL VIDEO";

  const closeButton = document.createElement("button");

  closeButton.type = "button";
  closeButton.textContent = "✕ CLOSE";
  closeButton.setAttribute("aria-label", "Close video player");

  Object.assign(closeButton.style, {
    background: "#ff287d",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    padding: "10px 14px",
    cursor: "pointer",
    flexShrink: "0"
  });

  closeButton.addEventListener("click", closePlayer);

  // DoodStream embedded player
  const frame = document.createElement("iframe");

  frame.title = title.textContent;
  frame.src = "about:blank";
  frame.allow =
    "autoplay; fullscreen; picture-in-picture; encrypted-media";
  frame.allowFullscreen = true;
  frame.loading = "eager";
  frame.referrerPolicy = "strict-origin-when-cross-origin";

  Object.assign(frame.style, {
    display: "block",
    width: "100%",
    aspectRatio: "16 / 9",
    border: "none",
    background: "#000",
    borderRadius: "5px"
  });

  const message = createElement("p", {
    color: "#bbb",
    fontSize: "12px",
    lineHeight: "1.5",
    margin: "12px 0"
  });

  message.textContent =
    "If playback does not start, the DoodStream player may be unavailable, the video may still be processing, or the provider may block embedded playback.";

  const externalLink = document.createElement("a");

  externalLink.href = embedUrl;
  externalLink.target = "_blank";
  externalLink.rel = "noopener noreferrer";
  externalLink.textContent = "OPEN ON DOODSTREAM";

  Object.assign(externalLink.style, {
    display: "inline-block",
    color: "#ff287d",
    fontWeight: "bold",
    textDecoration: "none",
    padding: "8px 0"
  });

  header.append(title, closeButton);

  container.append(
    header,
    frame,
    message,
    externalLink
  );

  playerOverlay.appendChild(container);
  document.body.appendChild(playerOverlay);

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

  // Load the DoodStream player after attaching it to the page.
  frame.src = embedUrl;

  // This records a player opening, not confirmed viewing.
  if (videoId) {
    Promise.resolve()
      .then(() => recordVideoView(videoId))
      .catch(error => {
        console.warn(
          "X GIRL view-open recording failed:",
          error
        );
      });
  }
}

document.addEventListener("xgirl:play-approved-video", event => {
  openPlayer(event.detail);
});

export {
  openPlayer,
  closePlayer,
  getDoodStreamEmbedUrl
};
