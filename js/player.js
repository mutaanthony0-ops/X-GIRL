
/* =========================================
   X GIRL — DOODSTREAM VIDEO PLAYER
   Automatic DoodStream link recognition
   Main video host: DoodStream
========================================= */

import { recordVideoView } from "./videos.js";

let playerOverlay = null;
let currentVideoId = null;
let keyHandler = null;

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
  "dood.stream",
  "ds2play.com",
  "d000d.com",
  "d0o0d.com",
  "dooood.com"
]);

function isDoodStreamHost(hostname) {
  const host = hostname.toLowerCase();

  if (DOODSTREAM_HOSTS.has(host)) {
    return true;
  }

  return [...DOODSTREAM_HOSTS].some(
    domain => host.endsWith("." + domain)
  );
}

/* Extract and normalize supported DoodStream links. */
function getDoodStreamEmbedUrl(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("No video link was provided.");
  }

  let url;

  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("The video link is invalid.");
  }

  if (url.protocol !== "https:") {
    throw new Error("Please use a secure HTTPS video link.");
  }

  if (!isDoodStreamHost(url.hostname)) {
    throw new Error(
      "This link is not from an approved DoodStream domain."
    );
  }

  const match = url.pathname.match(
    /^\/(e|d)\/([a-zA-Z0-9_-]+)\/?$/i
  );

  if (!match) {
    throw new Error(
      "Unsupported DoodStream link format. Please use the Embed or Download link supplied by DoodStream."
    );
  }

  const linkType = match[1].toLowerCase();
  const fileCode = match[2];

  // DoodStream's ordinary download links can be
  // converted to the standard embed path.
  // Protected download links may require the separate
  // protected_embed URL supplied by DoodStream's API.
  url.pathname = `/e/${fileCode}`;

  // Keep provider parameters such as subtitle and poster settings.
  url.hash = "";

  return url.href;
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

function showPlayerError(message) {
  const error = document.createElement("div");

  Object.assign(error.style, {
    position: "fixed",
    inset: "0",
    zIndex: "1000000",
    background: "#090909",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "25px",
    fontSize: "16px"
  });

  error.textContent = message;
  document.body.appendChild(error);

  setTimeout(() => error.remove(), 5000);
}

function openPlayer(video) {
  if (!video || typeof video !== "object") {
    showPlayerError("This video is unavailable.");
    return;
  }

  if (
    video.status &&
    String(video.status).toLowerCase() !== "published"
  ) {
    showPlayerError("This video is not published.");
    return;
  }

  const provider = String(
    video.hostProvider || video.provider || ""
  ).trim().toLowerCase();

  if (
    provider &&
    provider !== "doodstream" &&
    provider !== "dood stream"
  ) {
    showPlayerError("This video is not hosted by DoodStream.");
    return;
  }

  const videoURL =
    video.videoURL ||
    video.videoUrl ||
    video.embedURL ||
    video.embedUrl ||
    "";

  let embedUrl;

  try {
    embedUrl = getDoodStreamEmbedUrl(videoURL);
  } catch (error) {
    console.error("X GIRL video link error:", error);
    showPlayerError(error.message);
    return;
  }

  closePlayer();

  currentVideoId = String(video.id || video.videoId || "");

  playerOverlay = createElement("div", {
    position: "fixed",
    inset: "0",
    zIndex: "999999",
    background: "rgba(0,0,0,0.98)",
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
    background: "#111",
    padding: "12px",
    borderRadius: "10px",
    boxSizing: "border-box"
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

  Object.assign(closeButton.style, {
    background: "#ff287d",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    padding: "10px 14px",
    cursor: "pointer"
  });

  closeButton.addEventListener("click", closePlayer);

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
    fontSize: "13px",
    lineHeight: "1.6",
    margin: "12px 0"
  });

  message.textContent =
    "Loading video from DoodStream. If playback fails, check whether the video is ready and whether its embed link is valid.";

  const externalLink = document.createElement("a");

  externalLink.href = embedUrl;
  externalLink.target = "_blank";
  externalLink.rel = "noopener noreferrer";
  externalLink.textContent = "OPEN VIDEO ON DOODSTREAM";

  Object.assign(externalLink.style, {
    display: "inline-block",
    color: "#ff287d",
    fontWeight: "bold",
    textDecoration: "none",
    padding: "10px 0"
  });

  header.append(title, closeButton);
  container.append(header, frame, message, externalLink);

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

  // Load the provider player only after the iframe
  // has been attached to the document.
  frame.src = embedUrl;

  // This records a player opening, not confirmed watching.
  if (currentVideoId) {
    Promise.resolve()
      .then(() => recordVideoView(currentVideoId))
      .catch(error => {
        console.warn(
          "X GIRL view recording failed:",
          error
        );
      });
  }
}

document.addEventListener(
  "xgirl:play-approved-video",
  event => {
    openPlayer(event.detail);
  }
);

export {
  openPlayer,
  closePlayer,
  getDoodStreamEmbedUrl
};
