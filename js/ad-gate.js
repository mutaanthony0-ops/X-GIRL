
document.addEventListener("xgirl:open-video", (event) => {
  const video = event.detail;

  if (!video) return;

  document.dispatchEvent(
    new CustomEvent("xgirl:play-approved-video", {
      detail: video
    })
  );
});

console.log("X GIRL video access initialized.");
