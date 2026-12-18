
/* =====================================
   X GIRL — VIDEO PLAYER INITIALIZATION
===================================== */

async function initializeVideoPlayer() {
  try {
    await import("./player.js");

    console.log("X GIRL video player initialized successfully.");

    document.dispatchEvent(
      new CustomEvent("xgirl:player-ready")
    );

  } catch (error) {
    console.error("X GIRL video player initialization failed:", error);

    document.dispatchEvent(
      new CustomEvent("xgirl:player-error", {
        detail: {
          message: error.message
        }
      })
    );
  }
}

initializeVideoPlayer();
