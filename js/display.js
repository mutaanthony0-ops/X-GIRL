
export function displayVideos(videos = []) {
  const grid = document.getElementById("videoGrid");

  if (!grid) {
    console.error("Video grid not found.");
    return;
  }

  grid.replaceChildren();

  // Always display two columns.
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
  grid.style.gap = "8px";

  if (!Array.isArray(videos) || videos.length === 0) {
    grid.textContent = "No videos available yet.";
    return;
  }

  videos.slice(0, 6).forEach((video) => {
    const card = document.createElement("article");
    card.className = "video-card";

    const image = document.createElement("img");

    image.src =
      video.thumbnailURL ||
      video.thumbnailUrl ||
      video.coverURL ||
      video.coverUrl ||
      video.thumbnail ||
      "";

    image.alt = video.title || "Video cover";
    image.loading = "lazy";

    const title = document.createElement("h3");
    title.textContent = video.title || "Untitled video";

    card.append(image, title);

    card.addEventListener("click", () => {
      document.dispatchEvent(
        new CustomEvent("xgirl:open-video", {
          detail: video
        })
      );
    });

    grid.appendChild(card);
  });
}

export const renderVideos = displayVideos;
