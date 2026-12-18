
export function displayVideos(videos = []) {
  const grid = document.getElementById("videoGrid");

  if (!grid) {
    console.error("Video grid not found.");
    return;
  }

  grid.replaceChildren();

  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
  grid.style.gap = "5px";
  grid.style.padding = "5px";

  if (!Array.isArray(videos) || videos.length === 0) {
    grid.textContent = "No videos available yet.";
    return;
  }

  videos.slice(0, 6).forEach((video) => {
    const cover = document.createElement("button");

    cover.type = "button";
    cover.style.cssText = `
      display: block;
      width: 100%;
      padding: 0;
      margin: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      overflow: hidden;
    `;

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

    image.style.cssText = `
      display: block;
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      background: #191919;
    `;

    cover.appendChild(image);

    cover.addEventListener("click", () => {
      document.dispatchEvent(
        new CustomEvent("xgirl:open-video", {
          detail: video
        })
      );
    });

    grid.appendChild(cover);
  });
}

export const renderVideos = displayVideos;
