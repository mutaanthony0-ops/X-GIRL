
import { getVideoEmbedUrl, recordVideoView } from "./videos.js";

let playerOverlay = null;
let currentVideoId = null;

function closePlayer() {
  if (playerOverlay) {
    playerOverlay.remove();
    playerOverlay = null;
  }

  currentVideoId = null;
}

function openPlayer(video) {
  const videoURL = video?.videoURL || video?.videoUrl || "";

  if (!video || !videoURL) {
    alert("This video is currently unavailable.");
    return;
  }

  const videoId = video.id || video.videoId || "";

  let embedUrl;

  try {
    embedUrl = getVideoEmbedUrl(videoURL);
  } catch (error) {
    console.error("Video URL error:", error);
    alert("Invalid or unsupported video link.");
    return;
  }

  closePlayer();
  currentVideoId = videoId;

  playerOverlay = document.createElement("div");

  Object.assign(playerOverlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "99999",
    background: "rgba(0,0,0,0.97)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px",
    overflowY: "auto"
  });

  const container = document.createElement("div");

  Object.assign(container.style, {
    width: "100%",
    maxWidth: "950px",
    position: "relative",
    background: "#111",
    padding: "12px",
    borderRadius: "10px",
    boxSizing: "border-box"
  });

  const header = document.createElement("div");

  Object.assign(header.style, {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "12px"
  });

  const title = document.createElement("h3");
  title.textContent = video.title || "X GIRL VIDEO";

  Object.assign(title.style, {
    color: "#fff",
    fontSize: "16px",
    margin: "0",
    overflowWrap: "anywhere"
  });

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "✕ CLOSE";

  Object.assign(closeButton.style, {
    padding: "10px 14px",
    background: "#ff287d",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    flexShrink: "0"
  });

  closeButton.addEventListener("click", closePlayer);

  const frame = document.createElement("iframe");

  frame.src = embedUrl;
  frame.title = title.textContent;
  frame.allow =
    "autoplay; fullscreen; picture-in-picture; encrypted-media";
  frame.allowFullscreen = true;
  frame.loading = "eager";
  frame.referrerPolicy = "strict-origin-when-cross-origin";

  Object.assign(frame.style, {
    display: "block",
    width: "100%",
    aspectRatio: "16 / 9",
    border: "0",
    background: "#000",
    borderRadius: "6px"
  });

  const fallback = document.createElement("p");
  fallback.textContent = "If the player does not load, open the video directly on its hosting website.";

  Object.assign(fallback.style, {
    color: "#bbb",
    fontSize: "13px",
    lineHeight: "1.5",
    margin: "12px 0 6px"
  });

  const externalLink = document.createElement("a");
  externalLink.href = videoURL;
  externalLink.textContent = "OPEN VIDEO ON HOST";
  externalLink.target = "_blank";
  externalLink.rel = "noopener noreferrer";

  Object.assign(externalLink.style, {
    display: "inline-block",
    color: "#ff287d",
    fontWeight: "bold",
    fontSize: "14px",
    textDecoration: "none",
    padding: "8px 0"
  });

  header.append(title, closeButton);
  container.append(header, frame, fallback, externalLink);
  playerOverlay.appendChild(container);
  document.body.appendChild(playerOverlay);

  playerOverlay.addEventListener("click", (event) => {
    if (event.target === playerOverlay) {
      closePlayer();
    }
  });

  if (videoId) {
    recordVideoView(videoId).catch((error) => {
      console.warn("Video view could not be recorded:", error);
    });
  }
}

document.addEventListener("xgirl:play-approved-video", (event) => {
  openPlayer(event.detail);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePlayer();
  }
});

export { openPlayer, closePlayer };
