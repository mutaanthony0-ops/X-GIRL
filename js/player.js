let playerOverlay = null;
let currentVideo = null;

function closePlayer() {
  if (!playerOverlay) return;

  const videoElement = playerOverlay.querySelector("video");

  if (videoElement) {
    videoElement.pause();
    videoElement.removeAttribute("src");
    videoElement.load();
  }

  playerOverlay.remove();
  playerOverlay = null;
  currentVideo = null;
}

function getVideoURL(video) {
  return (
    video.videoURL ||
    video.videoUrl ||
    video.mediaURL ||
    video.mediaUrl ||
    video.downloadURL ||
    video.url ||
    ""
  );
}

function openPlayer(video) {
  if (!video) return;

  const videoURL = getVideoURL(video);

  if (!videoURL) {
    alert("This video does not have a valid video URL.");
    return;
  }

  closePlayer();
  currentVideo = video;

  playerOverlay = document.createElement("div");

  playerOverlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:99999;
    background:#000;
    display:flex;
    flex-direction:column;
    color:#fff;
    font-family:Arial,sans-serif;
  `;

  const header = document.createElement("div");

  header.style.cssText = `
    height:55px;
    display:flex;
    align-items:center;
    justify-content:space-between;
    padding:0 15px;
    background:#111;
  `;

  const title = document.createElement("div");
  title.textContent = video.title || "X GIRL";
  title.style.cssText = `
    font-size:16px;
    font-weight:bold;
    overflow:hidden;
    text-overflow:ellipsis;
    white-space:nowrap;
  `;

  const closeButton = document.createElement("button");
  closeButton.textContent = "✕";
  closeButton.style.cssText = `
    background:#e94b9a;
    color:white;
    border:0;
    border-radius:6px;
    padding:9px 15px;
    font-size:18px;
    cursor:pointer;
  `;

  closeButton.addEventListener("click", closePlayer);

  header.append(title, closeButton);

  const videoElement = document.createElement("video");

  videoElement.src = videoURL;
  videoElement.controls = true;
  videoElement.autoplay = true;
  videoElement.playsInline = true;
  videoElement.preload = "metadata";

  videoElement.style.cssText = `
    width:100%;
    height:calc(100% - 55px);
    object-fit:contain;
    background:#000;
  `;

  videoElement.addEventListener("error", () => {
    alert("Unable to play this video. Please check the video file or URL.");
  });

  playerOverlay.append(header, videoElement);
  document.body.appendChild(playerOverlay);

  videoElement.play().catch(() => {
    // The viewer can press Play if automatic playback is blocked.
  });
}

// Playback is allowed only after the advertisement gate approves it.
window.addEventListener("xgirl:play-approved-video", (event) => {
  openPlayer(event.detail?.video);
});

// Close the player with the Escape key.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && playerOverlay) {
    closePlayer();
  }
});
