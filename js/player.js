// X GIRL — VIDEO PLAYER
import {
  getVideoEmbedUrl,
  recordVideoView
} from "./videos.js";

let playerOverlay = null;

function closePlayer() {
  if (playerOverlay) {
    playerOverlay.remove();
    playerOverlay = null;
  }
}

function openPlayer(videoData) {
  const video = videoData?.video || videoData;

  if (!video) return;

  const videoURL =
    video.videoURL ||
    video.videoUrl ||
    video.url ||
    video.embedURL ||
    video.embedUrl ||
    "";

  const embedURL = getVideoEmbedUrl(videoURL);

  if (!embedURL) {
    alert("This video link is invalid or unsupported.");
    return;
  }

  closePlayer();

  playerOverlay = document.createElement("div");
  playerOverlay.id = "xgirlPlayerOverlay";

  Object.assign(playerOverlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "99999",
    background: "rgba(0,0,0,0.96)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px"
  });

  const topBar = document.createElement("div");

  Object.assign(topBar.style, {
    width: "100%",
    maxWidth: "1000px",
    display: "flex",
    justifyContent: "flex-end",
    marginBottom: "10px"
  });

  const closeButton = document.createElement("button");
  closeButton.textContent = "✕ CLOSE";

  Object.assign(closeButton.style, {
    background: "#e94b9a",
    color: "#fff",
    border: "0",
    borderRadius: "6px",
    padding: "10px 18px",
    fontWeight: "bold",
    cursor: "pointer"
  });

  closeButton.addEventListener("click", closePlayer);
  topBar.appendChild(closeButton);

  const frame = document.createElement("iframe");

  frame.src = embedURL;
  frame.title = video.title || "X GIRL Video";
  frame.allow =
    "autoplay; fullscreen; picture-in-picture; encrypted-media";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";

  Object.assign(frame.style, {
    width: "100%",
    maxWidth: "1000px",
    aspectRatio: "16 / 9",
    border: "0",
    background: "#000",
    borderRadius: "8px"
  });

  playerOverlay.appendChild(topBar);
  playerOverlay.appendChild(frame);
  document.body.appendChild(playerOverlay);

  if (video.id) {
    recordVideoView(video.id).catch(error => {
      console.error("Could not record video view:", error);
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
