
import { auth } from "./firebase.js";
import { isOwner } from "./owner.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getAllVideos,
  addVideo,
  publishVideo,
  updateVideo,
  deleteVideo,
  migratePublishedVideos
} from "./videos.js";

// =====================================
// ELEMENTS
// =====================================

const status = document.getElementById("status");
const managementContent = document.getElementById("managementContent");

const videoForm = document.getElementById("videoForm");
const formPanel = document.getElementById("formPanel");
const listPanel = document.getElementById("listPanel");

const formHeading = document.getElementById("formHeading");
const listHeading = document.getElementById("listHeading");
const videoList = document.getElementById("videoList");

const saveButton = document.getElementById("saveButton");
const cancelEditButton = document.getElementById("cancelEditButton");

const addTab = document.getElementById("addTab");
const allTab = document.getElementById("allTab");
const publishedTab = document.getElementById("publishedTab");
const unpublishedTab = document.getElementById("unpublishedTab");

const fields = {
  title: document.getElementById("title"),
  videoURL: document.getElementById("videoURL"),
  thumbnailURL: document.getElementById("thumbnailURL"),
  category: document.getElementById("category"),
  description: document.getElementById("description"),
  creatorName: document.getElementById("creatorName"),
  creatorEmail: document.getElementById("creatorEmail")
};

let allVideos = [];
let editingVideoId = null;
let currentFilter = "all";

// =====================================
// MIGRATION BUTTON
// =====================================

const migrateButton = document.createElement("button");

migrateButton.type = "button";
migrateButton.textContent = "MIGRATE PUBLISHED VIDEOS";

migrateButton.style.cssText = `
  display:block;
  width:100%;
  padding:15px;
  margin:15px 0;
  background:#e91e78;
  color:white;
  border:0;
  border-radius:8px;
  font-weight:bold;
  cursor:pointer;
`;

migrateButton.hidden = true;

managementContent.prepend(migrateButton);

// =====================================
// SECURITY
// =====================================

function showStatus(message) {
  if (status) status.textContent = message;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

onAuthStateChanged(auth, async user => {
  if (!user || !isOwner(user)) {
    managementContent.classList.add("hidden");
    migrateButton.hidden = true;
    showStatus("Access denied. Owner account required.");
    return;
  }

  managementContent.classList.remove("hidden");
  migrateButton.hidden = false;

  showStatus("Owner verified. Loading video management...");

  await loadVideos();
});

// =====================================
// MIGRATE PUBLISHED VIDEOS
// =====================================

migrateButton.addEventListener("click", async () => {
  if (!auth.currentUser || !isOwner(auth.currentUser)) {
    showStatus("Access denied.");
    return;
  }

  const confirmed = confirm(
    "Copy all published videos into publicVideos? Original records will remain untouched."
  );

  if (!confirmed) return;

  migrateButton.disabled = true;
  migrateButton.textContent = "MIGRATING...";

  try {
    const result = await migratePublishedVideos();

    showStatus(result.message);

    await loadVideos();

  } catch (error) {
    console.error("Video migration failed:", error);
    showStatus("Migration failed: " + error.message);

  } finally {
    migrateButton.disabled = false;
    migrateButton.textContent = "MIGRATE PUBLISHED VIDEOS";
  }
});

// =====================================
// LOAD VIDEOS
// =====================================

async function loadVideos() {
  try {
    allVideos = await getAllVideos();

    if (!Array.isArray(allVideos)) {
      allVideos = [];
    }

    showStatus("Video management ready.");
    renderVideos();

  } catch (error) {
    console.error(error);
    showStatus("Could not load videos: " + error.message);
  }
}

// =====================================
// FILTER VIDEOS
// =====================================

function getFilteredVideos() {
  if (currentFilter === "published") {
    return allVideos.filter(video =>
      video.status === "published" && !video.deleted
    );
  }

  if (currentFilter === "unpublished") {
    return allVideos.filter(video =>
      video.status !== "published" && !video.deleted
    );
  }

  return allVideos.filter(video => !video.deleted);
}

// =====================================
// DISPLAY VIDEOS
// =====================================

function renderVideos() {
  const videos = getFilteredVideos();

  videoList.innerHTML = "";

  if (videos.length === 0) {
    videoList.innerHTML =
      '<p class="empty">No videos found in this section.</p>';
    return;
  }

  videos.forEach(video => {
    const id = escapeHTML(video.id);
    const title = escapeHTML(video.title);
    const category = escapeHTML(video.category);
    const description = escapeHTML(video.description);
    const thumbnail = escapeHTML(
      video.thumbnailURL || video.thumbnail || ""
    );
    const creator = escapeHTML(video.creatorName);
    const published = video.status === "published";

    const item = document.createElement("article");
    item.className = "video-item";

    item.innerHTML = `
      <img
        src="${thumbnail}"
        alt="${title}"
        loading="lazy"
        onerror="this.style.visibility='hidden'"
      >

      <div>
        <h3>${title}</h3>
        <p>Category: ${category || "Not specified"}</p>
        <p>Creator: ${creator || "Not specified"}</p>
        <p>Status: ${published ? "PUBLISHED" : "UNPUBLISHED"}</p>
        <p>${description}</p>

        <div class="video-actions">
          <button type="button"
            data-action="edit"
            data-id="${id}">
            EDIT
          </button>

          ${
            published
            ? '<span style="color:#70d990;font-size:12px;padding:9px;">PUBLISHED</span>'
            : `<button type="button"
                data-action="publish"
                data-id="${id}">
                PUBLISH
              </button>`
          }

          <button type="button"
            class="danger"
            data-action="delete"
            data-id="${id}">
            DELETE
          </button>
        </div>
      </div>
    `;

    videoList.appendChild(item);
  });
}

// =====================================
// TABS
// =====================================

function setActiveTab(activeButton) {
  [addTab, allTab, publishedTab, unpublishedTab]
    .forEach(button => button.classList.remove("active"));

  activeButton.classList.add("active");
}

addTab.addEventListener("click", () => {
  setActiveTab(addTab);
  formPanel.classList.remove("hidden");
  listPanel.classList.add("hidden");
  resetForm();
});

allTab.addEventListener("click", () => {
  showList("all", "All Videos", allTab);
});

publishedTab.addEventListener("click", () => {
  showList("published", "Published Videos", publishedTab);
});

unpublishedTab.addEventListener("click", () => {
  showList("unpublished", "Unpublished Videos", unpublishedTab);
});

function showList(filter, heading, button) {
  currentFilter = filter;

  setActiveTab(button);

  formPanel.classList.add("hidden");
  listPanel.classList.remove("hidden");

  listHeading.textContent = heading;

  renderVideos();
}

// =====================================
// RESET FORM
// =====================================

function resetForm() {
  videoForm.reset();

  editingVideoId = null;

  formHeading.textContent = "Add New Video";
  saveButton.textContent = "SAVE VIDEO";

  cancelEditButton.classList.add("hidden");
}

// =====================================
// EDIT VIDEO
// =====================================

function editVideo(videoId) {
  const video = allVideos.find(item =>
    String(item.id) === String(videoId)
  );

  if (!video) {
    showStatus("Video not found.");
    return;
  }

  editingVideoId = videoId;

  fields.title.value = video.title || "";
  fields.videoURL.value = video.videoURL || video.videoUrl || video.videoURL || "";
  fields.thumbnailURL.value =
    video.thumbnailURL || video.thumbnail || "";
  fields.category.value = video.category || "";
  fields.description.value = video.description || "";
  fields.creatorName.value = video.creatorName || "";
  fields.creatorEmail.value = video.creatorEmail || "";

  formHeading.textContent =
    video.status === "published"
      ? "Edit Published Video"
      : "Edit Video";

  saveButton.textContent = "UPDATE VIDEO";

  cancelEditButton.classList.remove("hidden");

  formPanel.classList.remove("hidden");
  listPanel.classList.add("hidden");

  setActiveTab(addTab);

  window.scrollTo({ top: 0, behavior: "smooth" });

  showStatus("Editing: " + video.title);
}

cancelEditButton.addEventListener("click", () => {
  resetForm();

  formPanel.classList.remove("hidden");
  listPanel.classList.add("hidden");

  setActiveTab(addTab);

  showStatus("Editing cancelled.");
});

// =====================================
// SAVE OR UPDATE VIDEO
// =====================================

videoForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!auth.currentUser || !isOwner(auth.currentUser)) {
    showStatus("Access denied.");
    return;
  }

  const videoData = {
    title: fields.title.value.trim(),
    videoURL: fields.videoURL.value.trim(),
    thumbnailURL: fields.thumbnailURL.value.trim(),
    category: fields.category.value,
    description: fields.description.value.trim(),
    creatorName: fields.creatorName.value.trim(),
    creatorEmail: fields.creatorEmail.value.trim()
  };

  if (
    !videoData.title ||
    !videoData.videoURL ||
    !videoData.thumbnailURL ||
    !videoData.category
  ) {
    showStatus("Please complete all required fields.");
    return;
  }

  saveButton.disabled = true;

  try {
    if (editingVideoId) {
      await updateVideo(editingVideoId, videoData);
      showStatus("Video updated successfully.");
    } else {
      await addVideo(videoData);
      showStatus("Video saved successfully. It is currently unpublished.");
    }

    resetForm();
    await loadVideos();

    currentFilter = "all";
    showList("all", "All Videos", allTab);

  } catch (error) {
    console.error(error);
    showStatus("Save failed: " + error.message);

  } finally {
    saveButton.disabled = false;
  }
});

// =====================================
// VIDEO ACTIONS
// =====================================

videoList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  if (!auth.currentUser || !isOwner(auth.currentUser)) {
    showStatus("Access denied.");
    return;
  }

  const action = button.dataset.action;
  const videoId = button.dataset.id;

  if (action === "edit") {
    editVideo(videoId);
    return;
  }

  const video = allVideos.find(item =>
    String(item.id) === String(videoId)
  );

  if (!video) {
    showStatus("Video not found.");
    return;
  }

  if (action === "publish") {
    if (!confirm("Publish this video so visitors can see it?")) return;

    button.disabled = true;

    try {
      await publishVideo(videoId);
      showStatus("Video published successfully.");
      await loadVideos();

    } catch (error) {
      console.error(error);
      showStatus("Publishing failed: " + error.message);
      button.disabled = false;
    }

    return;
  }

  if (action === "delete") {
    if (!confirm("Permanently delete this video?")) return;

    button.disabled = true;

    try {
      await deleteVideo(videoId);
      showStatus("Video deleted successfully.");
      await loadVideos();

    } catch (error) {
      console.error(error);
      showStatus("Delete failed: " + error.message);
      button.disabled = false;
    }
  }
});
