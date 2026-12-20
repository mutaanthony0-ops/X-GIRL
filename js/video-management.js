
/* =========================================
   X GIRL — VIDEO MANAGEMENT
   DoodStream video management
   Automatic hosting cover retrieval
   Firebase database integration
========================================= */

import { auth } from "./firebase.js";
import { isOwner } from "./owner.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getAllVideos,
  addVideo,
  updateVideo,
  publishVideo,
  deleteVideo
} from "./videos.js";

let selectedVideoId = null;

const $ = id => document.getElementById(id);

function value(id) {
  return $(id)?.value?.trim() || "";
}

function message(text, error = false) {
  const output =
    $("managementMessage") ||
    $("videoMessage") ||
    $("statusMessage");

  if (!output) {
    console.log(text);
    return;
  }

  output.textContent = text;
  output.style.color = error ? "#ff5555" : "#36cc78";
}

function getVideoData() {
  return {
    title: value("title"),
    videoURL: value("videoURL"),
    category: value("category"),
    description: value("description"),
    creatorName: value("creatorName") || "X GIRL",
    creatorEmail: value("creatorEmail")
  };
}

function clearForm() {
  [
    "title",
    "videoURL",
    "category",
    "description",
    "creatorName",
    "creatorEmail"
  ].forEach(id => {
    if ($(id)) $(id).value = "";
  });

  selectedVideoId = null;

  const saveButton = $("saveVideo");
  if (saveButton) saveButton.textContent = "Add Video";
}

function fillForm(video) {
  if ($("title")) $("title").value = video.title || "";
  if ($("videoURL")) $("videoURL").value = video.videoURL || "";
  if ($("category")) $("category").value = video.category || "";
  if ($("description")) $("description").value = video.description || "";
  if ($("creatorName")) $("creatorName").value = video.creatorName || "";
  if ($("creatorEmail")) $("creatorEmail").value = video.creatorEmail || "";

  selectedVideoId = video.id;

  const saveButton = $("saveVideo");
  if (saveButton) saveButton.textContent = "Save Changes";

  message("Editing selected video.");
}

async function loadManagementVideos() {
  const container =
    $("videoManagementList") ||
    $("videosList") ||
    $("videoList");

  if (!container) return;

  try {
    const videos = await getAllVideos();

    container.replaceChildren();

    if (!videos.length) {
      container.textContent = "No videos found.";
      return;
    }

    videos.forEach(video => {
      const item = document.createElement("div");
      item.className = "managed-video";

      const image = document.createElement("img");
      image.src = video.thumbnailURL || "";
      image.alt = video.title || "Video cover";
      image.loading = "lazy";

      image.onerror = () => {
        image.hidden = true;
      };

      const title = document.createElement("h3");
      title.textContent = video.title || "Untitled video";

      const status = document.createElement("p");
      status.textContent = video.status || "pending";

      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.type = "button";
      edit.addEventListener("click", () => fillForm(video));

      const publish = document.createElement("button");
      publish.textContent = "Publish";
      publish.type = "button";
      publish.disabled = video.status === "published";

      publish.addEventListener("click", async () => {
        try {
          await publishVideo(video.id);
          message("Video published successfully.");
          await loadManagementVideos();
        } catch (error) {
          message(error.message, true);
        }
      });

      const remove = document.createElement("button");
      remove.textContent = "Delete";
      remove.type = "button";

      remove.addEventListener("click", async () => {
        if (!confirm("Delete this video permanently?")) return;

        try {
          await deleteVideo(video.id);
          message("Video deleted.");
          await loadManagementVideos();
        } catch (error) {
          message(error.message, true);
        }
      });

      item.append(image, title, status, edit, publish, remove);
      container.appendChild(item);
    });
  } catch (error) {
    message(error.message, true);
  }
}

async function saveVideo(event) {
  event?.preventDefault();

  try {
    const data = getVideoData();

    if (!data.title || !data.videoURL) {
      throw new Error("Enter a video title and video link.");
    }

    if (selectedVideoId) {
      await updateVideo(selectedVideoId, data);
      message("Video details updated.");
    } else {
      await addVideo(data);
      message("Video added successfully.");
    }

    clearForm();
    await loadManagementVideos();
  } catch (error) {
    message(error.message, true);
  }
}

function connectManagement() {
  const form = $("videoForm");

  if (form) {
    form.addEventListener("submit", saveVideo);
  }

  const saveButton = $("saveVideo");

  if (saveButton && !form) {
    saveButton.addEventListener("click", saveVideo);
  }

  const cancelButton = $("cancelEdit");

  if (cancelButton) {
    cancelButton.addEventListener("click", clearForm);
  }

  const refreshButton = $("refreshVideos");

  if (refreshButton) {
    refreshButton.addEventListener(
      "click",
      loadManagementVideos
    );
  }
}

onAuthStateChanged(auth, async user => {
  if (!user || !isOwner(user)) {
    message("Owner access required.", true);
    return;
  }

  connectManagement();
  await loadManagementVideos();
});

export {
  loadManagementVideos,
  clearForm
};
