
/* =========================================
   X GIRL — MAIN WEBSITE LOADER
   Connects Firebase videos to public gallery
========================================= */

import { getVideos } from "./videos.js";
import { displayVideos } from "./display.js";

let loading = false;

export async function loadXGirlVideos() {
  if (loading) return;

  loading = true;

  try {
    const videos = await getVideos();

    await displayVideos(videos);

    document.dispatchEvent(
      new CustomEvent("xgirl:content", {
        detail: { videos }
      })
    );

    console.log(
      `X GIRL: Loaded ${videos.length} published videos.`
    );

    return videos;
  } catch (error) {
    console.error("X GIRL video loading failed:", error);
    return [];
  } finally {
    loading = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadXGirlVideos();
});
