
import { getAdvertisements, recordAdView } from "./advertising.js";
import { hasPremiumAccess } from "./subscriptions.js";

const gate = document.createElement("div");

gate.id = "xgirlAdGate";

gate.style.cssText = `
  display:none;
  position:fixed;
  inset:0;
  z-index:10000;
  background:#100d13;
  color:white;
  padding:25px;
  overflow-y:auto;
  text-align:center;
`;

gate.innerHTML = `
  <div style="max-width:700px;margin:40px auto;">
    <h2 style="color:#ed459c;margin-bottom:15px;">X GIRL</h2>
    <h3>Advertisement</h3>
    <div id="adContent" style="margin:25px 0;"></div>
    <p id="adCountdown" style="color:#aaa3b0;">
      Preparing advertisement...
    </p>
    <button id="continueVideo" disabled style="
      margin-top:20px;
      padding:14px 25px;
      border:0;
      border-radius:7px;
      background:#ed459c;
      color:white;
      font-weight:bold;
      opacity:.5;
    ">CONTINUE TO VIDEO</button>
    <p id="adMessage" style="margin-top:15px;color:#aaa3b0;"></p>
  </div>
`;

document.body.appendChild(gate);

const adContent = gate.querySelector("#adContent");
const countdownText = gate.querySelector("#adCountdown");
const continueButton = gate.querySelector("#continueVideo");
const message = gate.querySelector("#adMessage");

let pendingVideo = null;
let countdownTimer = null;
let secondsRemaining = 5;

function playApprovedVideo(video) {
  gate.style.display = "none";

  window.dispatchEvent(
    new CustomEvent("xgirl:play-approved-video", {
      detail: { video }
    })
  );
}

function closeGate() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }

  gate.style.display = "none";
  pendingVideo = null;
  adContent.replaceChildren();
}

async function showAdvertisement(video) {
  pendingVideo = video;
  gate.style.display = "block";

  adContent.replaceChildren();
  continueButton.disabled = true;
  continueButton.style.opacity = ".5";
  continueButton.style.display = "inline-block";
  message.textContent = "";

  countdownText.textContent = "Loading advertisement...";

  try {
    const ads = await getAdvertisements();

    const ad = ads.find(item =>
      item.mediaURL || item.imageURL || item.embedURL
    );

    if (!ad) {
      countdownText.textContent =
        "No advertisement is currently available.";

      message.textContent =
        "This free video cannot be opened until an approved advertisement is available.";

      continueButton.style.display = "none";
      return;
    }

    const title = document.createElement("h3");
    title.textContent = ad.title || "Sponsored advertisement";
    adContent.appendChild(title);

    if (ad.imageURL) {
      const image = document.createElement("img");
      image.src = ad.imageURL;
      image.alt = ad.title || "Advertisement";
      image.style.cssText =
        "width:100%;max-height:350px;object-fit:contain;margin-top:15px;";
      adContent.appendChild(image);
    } else if (ad.mediaURL) {
      const media = document.createElement("video");
      media.src = ad.mediaURL;
      media.controls = true;
      media.playsInline = true;
      media.style.cssText =
        "width:100%;max-height:350px;background:black;margin-top:15px;";
      adContent.appendChild(media);
    } else if (ad.embedURL) {
      message.textContent =
        "This advertisement requires its provider's approved embed integration.";
      continueButton.style.display = "none";
      return;
    }

    if (ad.clickURL) {
      const link = document.createElement("a");
      link.href = ad.clickURL;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Learn more";
      link.style.cssText =
        "display:block;color:#ed459c;margin-top:15px;";
      adContent.appendChild(link);
    }

    await recordAdView(ad.id);

    secondsRemaining = Math.max(
      5,
      Number(ad.durationSeconds) || 5
    );

    countdownText.textContent =
      `Please view this advertisement. ${secondsRemaining} seconds remaining.`;

    countdownTimer = setInterval(() => {
      secondsRemaining--;

      countdownText.textContent =
        secondsRemaining > 0
          ? `${secondsRemaining} seconds remaining.`
          : "Advertisement complete.";

      if (secondsRemaining <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;

        continueButton.disabled = false;
        continueButton.style.opacity = "1";
      }
    }, 1000);

  } catch (error) {
    console.error("Advertisement error:", error);

    countdownText.textContent =
      "Advertisement could not be loaded.";

    message.textContent =
      "Please try again later.";

    continueButton.style.display = "none";
  }
}

continueButton.addEventListener("click", () => {
  if (!pendingVideo || continueButton.disabled) return;

  const video = pendingVideo;

  closeGate();
  playApprovedVideo(video);
});

window.addEventListener("xgirl:open-video", async (event) => {
  const video = event.detail.video;

  if (!video || !video.videoURL) return;

  try {
    if (await hasPremiumAccess()) {
      playApprovedVideo(video);
      return;
    }

    await showAdvertisement(video);

  } catch (error) {
    console.error(error);
    alert("Unable to verify your subscription.");
  }
});
