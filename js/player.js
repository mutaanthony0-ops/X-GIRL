
import { trackEvent } from "./analytics.js";

const playerContainer = document.createElement("section");

playerContainer.id = "xgirlPlayer";

playerContainer.style.cssText = `
  display:none;
  position:fixed;
  inset:0;
  z-index:9999;
  background:#100d13;
  color:white;
  padding:20px;
  overflow-y:auto;
`;

playerContainer.innerHTML = `
  <button id="closePlayer" style="
    background:#ed459c;
    color:white;
    border:0;
    padding:12px 20px;
    border-radius:6px;
    margin-bottom:20px;
    font-weight:bold;
  ">CLOSE VIDEO</button>

  <div id="playerContent"></div>
`;

document.body.appendChild(playerContainer);

const content = playerContainer.querySelector("#playerContent");

playerContainer.querySelector("#closePlayer")
  .addEventListener("click", () => {
    const video = content.querySelector("video");

    if (video) video.pause();

    playerContainer.style.display = "none";
    content.replaceChildren();
  });

window.addEventListener("xgirl:open-video", (event) => {
  const videoData = event.detail.video;

  if (!videoData || !videoData.videoURL) {
    alert("Video is unavailable.");
    return;
  }

  content.replaceChildren();

  const title = document.createElement("h2");
  title.textContent = videoData.title || "X GIRL Video";
  title.style.marginBottom = "15px";

  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = videoData.videoURL;

  video.style.cssText = `
    width:100%;
    max-height:70vh;
    background:black;
    border-radius:10px;
  `;

  video.addEventListener("play", () => {
    trackEvent("video_play", {
      video_id: videoData.id
    });
  });

  const description = document.createElement("p");
  description.textContent = videoData.description || "";
  description.style.cssText = `
    color:#aaa3b0;
    margin-top:15px;
    line-height:1.6;
  `;

  content.append(title, video, description);

  playerContainer.style.display = "block";
});
