
/* =========================================
   X GIRL — OWNER VIDEO MANAGEMENT
   Gallery Cover Upload + Video Management
========================================= */

import { auth, storage } from "./firebase.js";
import { isOwner } from "./owner.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

import {
  getAllVideos,
  addVideo,
  publishVideo,
  updateVideo,
  deleteVideo,
  migratePublishedVideos
} from "./videos.js";

// =========================================
// ELEMENTS
// =========================================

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

const thumbnailFile = document.getElementById("thumbnailFile");
const thumbnailPreview = document.getElementById("thumbnailPreview");

const fields = {
  title: document.getElementById("title"),
  videoURL: document.getElementById("videoURL"),
  thumbnailURL: document.getElementById("thumbnailURL"),
  category: document.getElementById("category"),
  description: document.getElementById("description"),
  creatorName: document.getElementById("creatorName"),
  creatorEmail: document.getElementById("creatorEmail")
};

const requiredElements = [
  status,
  managementContent,
  videoForm,
  formPanel,
  listPanel,
  formHeading,
  listHeading,
  videoList,
  saveButton,
  cancelEditButton,
  addTab,
  allTab,
  publishedTab,
  unpublishedTab,
  thumbnailFile,
  thumbnailPreview,
  ...Object.values(fields)
];

let allVideos = [];
let editingVideoId = null;
let currentFilter = "all";
let selectedCoverFile = null;
let previewObjectURL = null;
let saving = false;
let loading = false;
let authorized = false;

// =========================================
// GENERAL HELPERS
// =========================================

function showStatus(message) {
  if (status) status.textContent = String(message || "");
}

function validURL(value, required = false) {
  const text = String(value || "").trim();

  if (!text) {
    if (required) throw new Error("A URL is required.");
    return "";
  }

  let url;

  try {
    url = new URL(text);
  } catch {
    throw new Error("Please enter a valid URL.");
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Only HTTP and HTTPS links are accepted.");
  }

  return url.href;
}

function requireOwner() {
  if (!auth.currentUser || !isOwner(auth.currentUser)) {
    authorized = false;
    throw new Error("Access denied. Owner account required.");
  }
}

function initializeElements() {
  const missing = requiredElements.filter(element => !element);

  if (missing.length) {
    console.error("X GIRL video management is missing HTML elements.");
    showStatus("Management setup error. Check video-management.html.");
    return false;
  }

  return true;
}

// =========================================
// COVER IMAGE PREVIEW
// =========================================

function clearPreviewObjectURL() {
  if (previewObjectURL) {
    URL.revokeObjectURL(previewObjectURL);
    previewObjectURL = null;
  }
}

function showCoverPreview(source) {
  if (!thumbnailPreview) return;

  if (!source) {
    thumbnailPreview.removeAttribute("src");
    thumbnailPreview.style.display = "none";
    return;
  }

  thumbnailPreview.src = source;
  thumbnailPreview.style.display = "block";
}

thumbnailFile?.addEventListener("change", () => {
  const file = thumbnailFile.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    thumbnailFile.value = "";
    selectedCoverFile = null;
    showCoverPreview("");
    showStatus("Please select an image file.");
    return;
  }

  const maxSize = 10 * 1024 * 1024;

  if (file.size > maxSize) {
    thumbnailFile.value = "";
    selectedCoverFile = null;
    showCoverPreview("");
    showStatus("Cover image is too large. Maximum size is 10 MB.");
    return;
  }

  clearPreviewObjectURL();

  selectedCoverFile = file;
  previewObjectURL = URL.createObjectURL(file);

  showCoverPreview(previewObjectURL);

  showStatus("Cover selected: " + file.name);
});

// =========================================
// UPLOAD COVER TO FIREBASE STORAGE
// =========================================

async function uploadCoverImage(file) {
  requireOwner();

  if (!file) {
    throw new Error("Please select a cover image.");
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("The selected file is not an image.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Cover image must not exceed 10 MB.");
  }

  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-100);

  const path =
    "video-covers/" +
    auth.currentUser.uid +
    "/" +
    Date.now() +
    "_" +
    safeName;

  const storageReference = ref(storage, path);

  showStatus("Uploading cover image to Firebase Storage...");

  await uploadBytes(storageReference, file, {
    contentType: file.type,
    cacheControl: "public,max-age=31536000"
  });

  requireOwner();

  const downloadURL = await getDownloadURL(storageReference);

  return downloadURL;
}

// =========================================
// MIGRATION BUTTON
// =========================================

const migrateButton = document.createElement("button");

migrateButton.type = "button";
migrateButton.textContent = "MIGRATE PUBLISHED VIDEOS";
migrateButton.hidden = true;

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

managementContent?.prepend(migrateButton);

// =========================================
// AUTHENTICATION
// =========================================

function handleUnauthorized() {
  authorized = false;
  managementContent?.classList.add("hidden");
  migrateButton.hidden = true;
  showStatus("Access denied. Owner account required.");
}

onAuthStateChanged(
  auth,
  async user => {
    if (!user || !isOwner(user)) {
      handleUnauthorized();
      return;
    }

    authorized = true;
    managementContent?.classList.remove("hidden");
    migrateButton.hidden = false;

    showStatus("Owner verified. Loading video management...");

    await loadVideos();
  },
  error => {
    console.error("Video management authentication error:", error);
    handleUnauthorized();
    showStatus("Authentication error: " + error.message);
  }
);

// =========================================
// MIGRATION
// =========================================

migrateButton.addEventListener("click", async () => {
  try {
    requireOwner();

    if (migrateButton.disabled) return;

    if (!confirm(
      "Copy all published videos into publicVideos? Original records will remain untouched."
    )) return;

    migrateButton.disabled = true;
    migrateButton.textContent = "MIGRATING...";

    const result = await migratePublishedVideos();

    showStatus(result?.message || "Video migration completed.");

    await loadVideos();

  } catch (error) {
    console.error("Video migration failed:", error);
    showStatus("Migration failed: " + error.message);

  } finally {
    migrateButton.disabled = false;
    migrateButton.textContent = "MIGRATE PUBLISHED VIDEOS";
  }
});

// =========================================
// LOAD VIDEOS
// =========================================

async function loadVideos() {
  if (loading) return;

  try {
    requireOwner();

    loading = true;
    showStatus("Loading videos...");

    const result = await getAllVideos();

    requireOwner();

    allVideos = Array.isArray(result) ? result : [];

    renderVideos();

    showStatus(
      `Video management ready. ${allVideos.length} video record(s) found.`
    );

  } catch (error) {
    console.error("Video loading failed:", error);

    allVideos = [];
    videoList?.replaceChildren();

    showStatus("Could not load videos: " + error.message);

  } finally {
    loading = false;
  }
}

// =========================================
// FILTER VIDEOS
// =========================================

function getFilteredVideos() {
  const activeVideos = allVideos.filter(video =>
    video && !video.deleted
  );

  if (currentFilter === "published") {
    return activeVideos.filter(video =>
      video.status === "published"
    );
  }

  if (currentFilter === "unpublished") {
    return activeVideos.filter(video =>
      video.status !== "published"
    );
  }

  return activeVideos;
}

// =========================================
// DISPLAY VIDEOS
// =========================================

function renderVideos() {
  if (!videoList) return;

  videoList.replaceChildren();

  const videos = getFilteredVideos();

  if (!videos.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No videos found in this section.";
    videoList.appendChild(empty);
    return;
  }

  videos.forEach(video => {
    const item = document.createElement("article");
    item.className = "video-item";

    const image = document.createElement("img");
    image.alt = video.title || "X GIRL video thumbnail";
    image.loading = "lazy";

    image.style.cssText = `
      display:block;
      width:100%;
      max-width:320px;
      aspect-ratio:16/9;
      object-fit:cover;
      background:#222;
      border-radius:7px;
    `;

    const thumbnailURL = video.thumbnailURL || video.thumbnail || "";

    if (thumbnailURL) {
      image.src = thumbnailURL;
      image.addEventListener("error", () => {
        image.style.visibility = "hidden";
      }, { once: true });
    } else {
      image.style.visibility = "hidden";
    }

    const content = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = video.title || "Untitled video";

    const category = document.createElement("p");
    category.textContent = "Category: " + (video.category || "Not specified");

    const creator = document.createElement("p");
    creator.textContent = "Creator: " + (video.creatorName || "Not specified");

    const state = document.createElement("p");
    const published = video.status === "published";
    state.textContent = published ? "Status: PUBLISHED" : "Status: UNPUBLISHED";

    const description = document.createElement("p");
    description.textContent = video.description || "";

    const actions = document.createElement("div");
    actions.className = "video-actions";

    function createActionButton(label, action, extraClass = "") {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.dataset.action = action;
      button.dataset.id = String(video.id || "");

      if (extraClass) button.className = extraClass;

      return button;
    }

    actions.appendChild(createActionButton("EDIT", "edit"));

    if (published) {
      const publishedLabel = document.createElement("span");
      publishedLabel.textContent = "PUBLISHED";
      publishedLabel.style.cssText =
        "color:#70d990;font-size:12px;padding:9px;";
      actions.appendChild(publishedLabel);
    } else {
      actions.appendChild(createActionButton("PUBLISH", "publish"));
    }

    actions.appendChild(createActionButton("DELETE", "delete", "danger"));

    content.append(title, category, creator, state, description, actions);
    item.append(image, content);
    videoList.appendChild(item);
  });
}

// =========================================
// TABS
// =========================================

function setActiveTab(activeButton) {
  [addTab, allTab, publishedTab, unpublishedTab].forEach(button => {
    button?.classList.remove("active");
  });

  activeButton?.classList.add("active");
}

addTab?.addEventListener("click", () => {
  if (!authorized) return;

  setActiveTab(addTab);
  formPanel.classList.remove("hidden");
  listPanel.classList.add("hidden");

  resetForm();
});

allTab?.addEventListener("click", () => {
  showList("all", "All Videos", allTab);
});

publishedTab?.addEventListener("click", () => {
  showList("published", "Published Videos", publishedTab);
});

unpublishedTab?.addEventListener("click", () => {
  showList("unpublished", "Unpublished Videos", unpublishedTab);
});

function showList(filter, heading, button) {
  if (!authorized) return;

  currentFilter = filter;
  setActiveTab(button);

  formPanel.classList.add("hidden");
  listPanel.classList.remove("hidden");

  listHeading.textContent = heading;
  renderVideos();
}

// =========================================
// RESET FORM
// =========================================

function resetForm() {
  if (!videoForm) return;

  clearPreviewObjectURL();

  videoForm.reset();

  selectedCoverFile = null;
  thumbnailFile.value = "";

  showCoverPreview("");

  editingVideoId = null;

  formHeading.textContent = "Add New Video";
  saveButton.textContent = "SAVE VIDEO";
  cancelEditButton.classList.add("hidden");
}

// =========================================
// EDIT VIDEO
// =========================================

function editVideo(videoId) {
  if (!authorized) return;

  const video = allVideos.find(item =>
    String(item.id) === String(videoId)
  );

  if (!video) {
    showStatus("Video not found.");
    return;
  }

  resetForm();

  editingVideoId = videoId;

  fields.title.value = video.title || "";
  fields.videoURL.value = video.videoURL || video.videoUrl || "";

  const existingThumbnail = video.thumbnailURL || video.thumbnail || "";

  fields.thumbnailURL.value = existingThumbnail;

  if (existingThumbnail) {
    showCoverPreview(existingThumbnail);
  }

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

  showStatus("Editing: " + (video.title || "Untitled video"));
}

cancelEditButton?.addEventListener("click", () => {
  if (!authorized) return;

  resetForm();

  formPanel.classList.remove("hidden");
  listPanel.classList.add("hidden");

  setActiveTab(addTab);
  showStatus("Editing cancelled.");
});

// =========================================
// SAVE OR UPDATE VIDEO
// =========================================

videoForm?.addEventListener("submit", async event => {
  event.preventDefault();

  if (saving) return;

  try {
    requireOwner();

    const videoData = {
      title: fields.title.value.trim(),
      videoURL: validURL(fields.videoURL.value, true),
      thumbnailURL: fields.thumbnailURL.value.trim(),
      category: fields.category.value.trim(),
      description: fields.description.value.trim(),
      creatorName: fields.creatorName.value.trim(),
      creatorEmail: fields.creatorEmail.value.trim()
    };

    if (!videoData.title || !videoData.category) {
      throw new Error("Please complete the title and category.");
    }

    if (
      videoData.creatorEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(videoData.creatorEmail)
    ) {
      throw new Error("Please enter a valid creator email address.");
    }

    if (!selectedCoverFile && !videoData.thumbnailURL) {
      throw new Error("Please choose a cover image from your phone.");
    }

    saving = true;
    saveButton.disabled = true;

    if (selectedCoverFile) {
      videoData.thumbnailURL = await uploadCoverImage(selectedCoverFile);
    }

    requireOwner();

    if (!videoData.thumbnailURL) {
      throw new Error("Cover image URL is missing.");
    }

    showStatus(editingVideoId ? "Updating video..." : "Saving video...");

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
    console.error("Video save failed:", error);
    showStatus("Save failed: " + error.message);

  } finally {
    saving = false;
    saveButton.disabled = false;
  }
});

// =========================================
// VIDEO ACTIONS
// =========================================

videoList?.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  try {
    requireOwner();

    const action = button.dataset.action;
    const videoId = button.dataset.id;

    if (!videoId) throw new Error("Video ID is missing.");

    if (action === "edit") {
      editVideo(videoId);
      return;
    }

    const video = allVideos.find(item =>
      String(item.id) === String(videoId)
    );

    if (!video) throw new Error("Video not found.");

    if (action === "publish") {
      if (!confirm("Publish this video so visitors can see it?")) return;

      button.disabled = true;
      await publishVideo(videoId);

      showStatus("Video published successfully.");
      await loadVideos();
      return;
    }

    if (action === "delete") {
      if (!confirm("Permanently delete this video?")) return;

      button.disabled = true;
      await deleteVideo(videoId);

      showStatus("Video deleted successfully.");
      await loadVideos();
    }

  } catch (error) {
    console.error("Video action failed:", error);
    showStatus("Action failed: " + error.message);
    button.disabled = false;
  }
});

// =========================================
// STARTUP
// =========================================

if (!initializeElements()) {
  console.error("X GIRL video management initialization stopped.");
}
