
import { getVideos } from "./videos.js";
import { recordVideoView } from "./videos.js";

const feed = document.getElementById("videoFeed");

let displayedVideos = [];
let loading = false;

function createVideoCard(video) {
  const card = document.createElement("article");

  card.style.cssText = `
    background:#1b1720;
    border:1px solid #302735;
    border-radius:12px;
    overflow:hidden;
    color:white;
  `;

  const title = document.createElement("h3");
  title.textContent = video.title || "Untitled video";
  title.style.cssText = "padding:12px;font-size:15px;";

  const description = document.createElement("p");
  description.textContent = video.description || "";
  description.style.cssText =
    "padding:0 12px 12px;color:#aaa3b0;font-size:13px;";

  const button = document.createElement("button");
  button.textContent = "WATCH VIDEO";
  button.style.cssText = `
    margin:0 12px 12px;
    padding:10px 15px;
    border:0;
    border-radius:6px;
    background:#ed459c;
    color:white;
    font-weight:bold;
  `;

  button.addEventListener("click", async () => {
    try {
      await recordVideoView(video.id);

      window.dispatchEvent(
        new CustomEvent("xgirl:open-video", {
          detail: { video }
        })
      );
    } catch (error) {
      console.error(error);
      alert("Unable to open this video.");
    }
  });

  card.append(title, description, button);

  return card;
}

async function loadVideos() {
  if (loading) return;

  loading = true;

  try {
    displayedVideos = await getVideos(6);

    feed.replaceChildren();

    if (!displayedVideos.length) {
      feed.textContent = "No published videos are available yet.";
      return;
    }

    feed.style.cssText = `
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:15px;
      align-items:start;
    `;

    displayedVideos.forEach(video => {
      feed.appendChild(createVideoCard(video));
    });

    if (window.innerWidth < 650) {
      feed.style.gridTemplateColumns = "repeat(2,minmax(0,1fr))";
    }

  } catch (error) {
    console.error("Video display error:", error);
    feed.textContent = "Unable to load videos.";
  } finally {
    loading = false;
  }
}

window.addEventListener("resize", () => {
  if (!displayedVideos.length) return;

  feed.style.gridTemplateColumns =
    window.innerWidth < 650
      ? "repeat(2,minmax(0,1fr))"
      : "repeat(3,minmax(0,1fr))";
});

window.addEventListener("xgirl:content", loadVideos);

loadVideos();
