
import { getVideos } from "./videos.js";

const grid =
  document.getElementById("videoGrid") ||
  document.querySelector("[data-video-grid]");

function createVideoCard(video) {
  const card = document.createElement("article");
  card.className = "video-card";

  const thumbnail = document.createElement("img");
  thumbnail.src =
    video.thumbnailURL ||
    video.thumbnailUrl ||
    video.imageURL ||
    video.imageUrl ||
    "";
  thumbnail.alt = video.title || "X GIRL video";
  thumbnail.loading = "lazy";

  const title = document.createElement("h3");
  title.textContent = video.title || "Untitled video";

  const description = document.createElement("p");
  description.textContent = video.description || "";

  const watchButton = document.createElement("button");
  watchButton.type = "button";
  watchButton.textContent = "WATCH VIDEO";

  watchButton.addEventListener("click", () => {
    window.dispatchEvent(
      new CustomEvent("xgirl:open-video", {
        detail: { video }
      })
    );
  });

  card.append(thumbnail, title, description, watchButton);

  return card;
}

async function loadVideos() {
  if (!grid) {
    console.error("X GIRL video grid was not found in index.html.");
    return;
  }

  grid.innerHTML = "<p>Loading videos...</p>";

  try {
    const videos = await getVideos();

    grid.innerHTML = "";

    if (!Array.isArray(videos) || videos.length === 0) {
      grid.textContent = "No videos are available yet.";
      return;
    }

    videos.forEach((video) => {
      grid.appendChild(createVideoCard(video));
    });

  } catch (error) {
    console.error("Could not load X GIRL videos:", error);
    grid.textContent = "Unable to load videos. Please try again.";
  }
}

window.addEventListener("xgirl:content", (event) => {
  const videos = event.detail?.videos;

  if (Array.isArray(videos)) {
    if (!grid) return;

    grid.innerHTML = "";

    if (videos.length === 0) {
      grid.textContent = "No videos are available yet.";
      return;
    }

    videos.forEach((video) => {
      grid.appendChild(createVideoCard(video));
    });
  } else {
    loadVideos();
  }
});

loadVideos();
