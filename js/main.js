
/* =========================================
   X GIRL — MAIN VIDEO LOADER
   Firebase → Public Gallery
========================================= */

import { getVideos } from "./videos.js";
import { displayVideos } from "./display.js";

let loading = false;

export async function loadXGirlVideos() {
  if (loading) return;

  loading = true;

  const gallery = document.getElementById("videoGallery");

  try {
    if (gallery) {
      gallery.textContent = "Loading videos...";
    }

    const videos = await getVideos();

    await displayVideos(videos);

    console.log(
      `X GIRL: ${videos.length} published videos loaded.`
    );

  } catch (error) {
    console.error("X GIRL video loading failed:", error);

    if (gallery) {
      gallery.textContent =
        "Unable to load videos. Please try again later.";
    }

  } finally {
    loading = false;
  }
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    loadXGirlVideos,
    { once: true }
  );
} else {
  loadXGirlVideos();
}
