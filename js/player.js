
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
  if (!video || !video.videoURL) {
    alert("This video is currently unavailable.");
    return;
  }

  const videoId = video.id || video.videoId || "";

  let embedUrl;

  try {
    embedUrl = getVideoEmbedUrl(video.videoURL);
  } catch (error) {
    console.error(error);
    alert("Invalid or unsupported video link.");
    return;
  }

  closePlayer();

  currentVideoId = videoId;

  playerOverlay = document.createElement("div");

  Object.assign(playerOverlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    background: "rgba(0,0,0,0.96)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "15px"
  });

  const container = document.createElement("div");

  Object.assign(container.style, {
    width: "100%",
    maxWidth: "950px",
    position: "relative",
    background: "#111",
    padding: "12px",
    borderRadius: "8px"
  });

  const closeButton = document.createElement("button");

  closeButton.textContent = "✕ CLOSE";

  Object.assign(closeButton.style, {
    display: "block",
    marginLeft: "auto",
    marginBottom: "10px",
    padding: "10px 15px",
    background: "#ff287d",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer"
  });

  closeButton.addEventListener("click", closePlayer);

  const title = document.createElement("h3");
  title.textContent = video.title || "X GIRL VIDEO";
  title.style.color = "#fff";

  const frame = document.createElement("iframe");

  frame.src = embedUrl;
  frame.title = title.textContent;
  frame.allow =
    "autoplay; fullscreen; picture-in-picture; encrypted-media";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";

  Object.assign(frame.style, {
    width: "100%",
    aspectRatio: "16 / 9",
    border: "0",
    background: "#000"
  });

  container.append(closeButton, title, frame);
  playerOverlay.appendChild(container);
  document.body.appendChild(playerOverlay);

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
