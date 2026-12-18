
import { getVideoEmbedUrl, recordVideoView } from "./videos.js";

let playerOverlay = null;

function closePlayer() {
  if (playerOverlay) {
    const frame = playerOverlay.querySelector("iframe");

    if (frame) frame.src = "about:blank";

    playerOverlay.remove();
    playerOverlay = null;
  }
}

function openPlayer(video) {
  const videoURL = video?.videoURL || video?.videoUrl || "";

  if (!video || !videoURL) {
    alert("This video is unavailable.");
    return;
  }

  let embedUrl;

  try {
    embedUrl = getVideoEmbedUrl(videoURL);
  } catch (error) {
    console.error("DoodStream URL error:", error);
    alert("Unsupported video link: " + error.message);
    return;
  }

  closePlayer();

  playerOverlay = document.createElement("div");

  Object.assign(playerOverlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "999999",
    background: "#000",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px",
    boxSizing: "border-box"
  });

  const container = document.createElement("div");

  Object.assign(container.style, {
    width: "100%",
    maxWidth: "1000px",
    background: "#111",
    padding: "12px",
    borderRadius: "8px",
    boxSizing: "border-box"
  });

  const header = document.createElement("div");

  Object.assign(header.style, {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    marginBottom: "12px"
  });

  const title = document.createElement("div");
  title.textContent = video.title || "X GIRL VIDEO";

  Object.assign(title.style, {
    color: "#fff",
    fontSize: "16px",
    fontWeight: "bold",
    overflowWrap: "anywhere"
  });

  const closeButton = document.createElement("button");
  closeButton.textContent = "✕ CLOSE";
  closeButton.type = "button";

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

  frame.src = embedUrl;
  frame.title = title.textContent;
  frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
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

  const message = document.createElement("p");
  message.textContent =
    "If the video does not load, the hosting provider may be blocking embedded playback.";

  Object.assign(message.style, {
    color: "#bbb",
    fontSize: "12px",
    lineHeight: "1.5"
  });

  const externalLink = document.createElement("a");
  externalLink.href = embedUrl;
  externalLink.target = "_blank";
  externalLink.rel = "noopener noreferrer";
  externalLink.textContent = "OPEN VIDEO HOST";

  Object.assign(externalLink.style, {
    color: "#ff287d",
    fontWeight: "bold",
    textDecoration: "none"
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

  const videoId = video.id || video.videoId || "";

  if (videoId) {
    recordVideoView(videoId).catch(error => {
      console.warn("View count error:", error);
    });
  }
}

document.addEventListener("xgirl:play-approved-video", event => {
  openPlayer(event.detail);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closePlayer();
  }
});

export { openPlayer, closePlayer };
