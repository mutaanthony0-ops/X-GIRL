
import { getAdvertisements, recordAdView } from "./advertising.js";
import { hasPremiumAccess } from "./subscriptions.js";

let gateOpen = false;

function showMessage(message) {
  const overlay = document.createElement("div");

  overlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:100000;
    background:#080808;
    color:white;
    display:flex;
    align-items:center;
    justify-content:center;
    padding:20px;
    text-align:center;
    font-family:Arial,sans-serif;
  `;

  const content = document.createElement("div");
  content.textContent = message;
  content.style.cssText = "max-width:400px;font-size:18px;";

  overlay.appendChild(content);
  document.body.appendChild(overlay);

  setTimeout(() => overlay.remove(), 3000);
}

function createGate(ad, video) {
  const overlay = document.createElement("div");

  overlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:100000;
    background:#080808;
    color:white;
    display:flex;
    align-items:center;
    justify-content:center;
    padding:18px;
    font-family:Arial,sans-serif;
  `;

  const panel = document.createElement("div");
  panel.style.cssText = `
    width:100%;
    max-width:600px;
    text-align:center;
  `;

  const heading = document.createElement("h2");
  heading.textContent = "ADVERTISEMENT";

  const media = document.createElement("div");
  media.style.cssText = `
    width:100%;
    min-height:180px;
    background:#171717;
    display:flex;
    align-items:center;
    justify-content:center;
    overflow:hidden;
    border-radius:10px;
  `;

  if (ad.mediaURL || ad.mediaUrl) {
    const adVideo = document.createElement("video");
    adVideo.src = ad.mediaURL || ad.mediaUrl;
    adVideo.autoplay = true;
    adVideo.muted = true;
    adVideo.playsInline = true;
    adVideo.controls = true;
    adVideo.style.cssText = "width:100%;max-height:350px;object-fit:contain;";
    media.appendChild(adVideo);
  } else if (ad.imageURL || ad.imageUrl) {
    const image = document.createElement("img");
    image.src = ad.imageURL || ad.imageUrl;
    image.alt = ad.title || "Advertisement";
    image.style.cssText = "width:100%;max-height:350px;object-fit:contain;";
    media.appendChild(image);
  } else {
    const message = document.createElement("p");
    message.textContent = "Advertisement creative unavailable.";
    media.appendChild(message);
  }

  const countdown = document.createElement("p");
  countdown.textContent = "Your video will be ready in 3 seconds.";
  countdown.style.cssText = "font-size:17px;margin:20px 0;";

  const continueButton = document.createElement("button");
  continueButton.textContent = "PLEASE WAIT...";
  continueButton.disabled = true;
  continueButton.style.cssText = `
    padding:13px 25px;
    background:#e94b9a;
    color:white;
    border:0;
    border-radius:7px;
    font-size:16px;
    font-weight:bold;
    opacity:.6;
  `;

  panel.append(heading, media, countdown, continueButton);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  let seconds = 3;

  const timer = setInterval(() => {
    seconds--;

    if (seconds > 0) {
      countdown.textContent =
        `Your video will be ready in ${seconds} seconds.`;
      return;
    }

    clearInterval(timer);

    countdown.textContent = "Advertisement completed.";
    continueButton.textContent = "CONTINUE TO VIDEO";
    continueButton.disabled = false;
    continueButton.style.opacity = "1";
    continueButton.style.cursor = "pointer";
  }, 1000);

  continueButton.addEventListener("click", async () => {
    if (continueButton.disabled) return;

    continueButton.disabled = true;

    try {
      if (ad.id) {
        await recordAdView(ad.id);
      }
    } catch (error) {
      console.error("Advertisement view recording failed:", error);
    }

    overlay.remove();
    gateOpen = false;

    window.dispatchEvent(
      new CustomEvent("xgirl:play-approved-video", {
        detail: { video }
      })
    );
  });
}

async function handleVideoRequest(video) {
  if (!video || gateOpen) return;

  gateOpen = true;

  try {
    const premium = await hasPremiumAccess();

    if (premium) {
      gateOpen = false;

      window.dispatchEvent(
        new CustomEvent("xgirl:play-approved-video", {
          detail: { video }
        })
      );

      return;
    }

    const advertisements = await getAdvertisements();

    const usableAds = (advertisements || []).filter((ad) =>
      ad.mediaURL ||
      ad.mediaUrl ||
      ad.imageURL ||
      ad.imageUrl
    );

    if (usableAds.length === 0) {
      gateOpen = false;
      showMessage("No advertisement is currently available. Please try again later.");
      return;
    }

    const selectedAd =
      usableAds[Math.floor(Math.random() * usableAds.length)];

    createGate(selectedAd, video);

  } catch (error) {
    console.error("X GIRL advertisement gate error:", error);
    gateOpen = false;
    showMessage("We could not load the advertisement. Please try again.");
  }
}

window.addEventListener("xgirl:open-video", (event) => {
  handleVideoRequest(event.detail?.video);
});
