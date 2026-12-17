// X GIRL — TEMPORARILY DISABLED AD GATE
// Free videos play directly.
// Advertising functionality can be restored later.

document.addEventListener("xgirl:open-video", (event) => {
  const video = event.detail;

  if (!video) {
    console.error("X GIRL: No video information received.");
    return;
  }

  document.dispatchEvent(
    new CustomEvent("xgirl:play-approved-video", {
      detail: video
    })
  );
});
