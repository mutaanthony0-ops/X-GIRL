

/* =========================================
   X GIRL — VIDEO DATABASE & PLAYBACK
   Public gallery / Owner management
   DoodStream / Analytics / Likes
========================================= */

import { auth, database } from "./firebase.js";
import { OWNER_UID } from "./owner.js";

import {
  ref,
  get,
  set,
  update,
  remove,
  push,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

// =========================================
// SECURITY
// =========================================

function checkOwner() {
  if (!auth.currentUser || auth.currentUser.uid !== OWNER_UID) {
    throw new Error("Owner access required.");
  }

  return auth.currentUser;
}

// =========================================
// DATA HELPERS
// =========================================

function getStoredVideoURL(video) {
  return video?.videoURL || video?.videoUrl || "";
}

function getStoredThumbnail(video) {
  return (
    video?.thumbnailURL ||
    video?.thumbnailUrl ||
    video?.coverURL ||
    video?.coverUrl ||
    video?.thumbnail ||
    ""
  );
}

function normalizeVideo(id, video) {
  return {
    id,
    ...video,
    videoURL: getStoredVideoURL(video),
    thumbnailURL: getStoredThumbnail(video)
  };
}

function validateText(value, field, required = false, maxLength = 5000) {
  const text = typeof value === "string" ? value.trim() : "";

  if (required && !text) {
    throw new Error(`${field} is required.`);
  }

  if (text.length > maxLength) {
    throw new Error(`${field} is too long.`);
  }

  return text;
}

function validateThumbnailURL(value) {
  const text = validateText(value, "Thumbnail URL", true, 2000);

  let url;

  try {
    url = new URL(text);
  } catch {
    throw new Error("Please enter a valid thumbnail URL.");
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Thumbnail links must use HTTP or HTTPS.");
  }

  return url.href;
}

function buildPublicVideo(video) {
  // Only public information is copied.
  // Never expose creatorEmail, creatorId or owner-only data.
  return {
    title: video.title || "",
    description: video.description || "",
    category: video.category || "",
    videoURL: getStoredVideoURL(video),
    thumbnailURL: getStoredThumbnail(video),
    creatorName: video.creatorName || "X GIRL",
    views: Number(video.views) || 0,
    likes: Number(video.likes) || 0,
    status: "published",
    deleted: false,
    createdAt: video.createdAt || Date.now()
  };
}

// =========================================
// PUBLIC VIDEO GALLERY
// =========================================

export async function getVideos() {
  const snapshot = await get(ref(database, "publicVideos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => normalizeVideo(id, video))
    .filter(video =>
      video.status === "published" &&
      video.deleted !== true
    )
    .sort((a, b) =>
      (Number(b.createdAt) || 0) -
      (Number(a.createdAt) || 0)
    );
}

// =========================================
// GET ONE PUBLIC VIDEO
// =========================================

export async function getVideoById(videoId) {
  if (!videoId) return null;

  const snapshot = await get(
    ref(database, `publicVideos/${videoId}`)
  );

  if (!snapshot.exists()) return null;

  const video = snapshot.val();

  if (
    video.status !== "published" ||
    video.deleted === true
  ) {
    return null;
  }

  return normalizeVideo(videoId, video);
}

// =========================================
// OWNER VIDEO MANAGEMENT
// =========================================

export async function getAllVideos() {
  checkOwner();

  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => normalizeVideo(id, video))
    .sort((a, b) =>
      (Number(b.createdAt) || 0) -
      (Number(a.createdAt) || 0)
    );
}

// =========================================
// ADD VIDEO
// =========================================

export async function addVideo(videoData = {}) {
  checkOwner();

  const title = validateText(
    videoData.title,
    "Video title",
    true,
    200
  );

  const videoURL = validateText(
    getStoredVideoURL(videoData),
    "Video link",
    true,
    2000
  );

  // Confirm the link belongs to a supported video host.
  getVideoEmbedUrl(videoURL);

  const thumbnailURL = validateThumbnailURL(
    getStoredThumbnail(videoData)
  );

  const creatorEmail = validateText(
    videoData.creatorEmail,
    "Creator email",
    false,
    254
  );

  if (
    creatorEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(creatorEmail)
  ) {
    throw new Error("Please enter a valid creator email.");
  }

  const videoRef = push(ref(database, "videos"));

  const videoId = videoRef.key;

  if (!videoId) {
    throw new Error("Could not create a video record.");
  }

  const privateVideo = {
    title,
    description: validateText(
      videoData.description,
      "Description",
      false,
      5000
    ),
    category: validateText(
      videoData.category,
      "Category",
      false,
      100
    ),
    videoURL,
    thumbnailURL,
    creatorName: validateText(
      videoData.creatorName || "X GIRL",
      "Creator name",
      false,
      150
    ),
    creatorEmail,
    creatorId: auth.currentUser.uid,
    views: 0,
    likes: 0,
    status: "pending",
    deleted: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  await set(videoRef, privateVideo);

  return videoId;
}

// =========================================
// PUBLISH VIDEO
// =========================================

export async function publishVideo(videoId) {
  checkOwner();

  if (!videoId) {
    throw new Error("Video ID is required.");
  }

  const snapshot = await get(
    ref(database, `videos/${videoId}`)
  );

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  const video = snapshot.val();

  if (video.deleted === true) {
    throw new Error("This video has been deleted.");
  }

  const publicVideo = buildPublicVideo(video);

  // One atomic multi-location update.
  // Both records change together.
  await update(ref(database), {
    [`videos/${videoId}/status`]: "published",
    [`videos/${videoId}/updatedAt`]: Date.now(),
    [`publicVideos/${videoId}`]: publicVideo
  });

  return true;
}

// =========================================
// UPDATE VIDEO
// =========================================

export async function updateVideo(videoId, changes = {}) {
  checkOwner();

  if (!videoId || !changes || typeof changes !== "object") {
    throw new Error("Video information is missing.");
  }

  const videoRef = ref(database, `videos/${videoId}`);
  const snapshot = await get(videoRef);

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  const existing = snapshot.val();
  const safeChanges = {};

  // Only accept fields that the owner can edit.
  const allowedFields = [
    "title",
    "description",
    "category",
    "videoURL",
    "thumbnailURL",
    "creatorName",
    "creatorEmail"
  ];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(changes, field)) {
      safeChanges[field] = changes[field];
    }
  }

  if ("videoUrl" in changes && !("videoURL" in changes)) {
    safeChanges.videoURL = changes.videoUrl;
  }

  if ("thumbnailUrl" in changes && !("thumbnailURL" in changes)) {
    safeChanges.thumbnailURL = changes.thumbnailUrl;
  }

  if ("title" in safeChanges) {
    safeChanges.title = validateText(
      safeChanges.title,
      "Video title",
      true,
      200
    );
  }

  if ("description" in safeChanges) {
    safeChanges.description = validateText(
      safeChanges.description,
      "Description",
      false,
      5000
    );
  }

  if ("category" in safeChanges) {
    safeChanges.category = validateText(
      safeChanges.category,
      "Category",
      false,
      100
    );
  }

  if ("videoURL" in safeChanges) {
    safeChanges.videoURL = validateText(
      safeChanges.videoURL,
      "Video link",
      true,
      2000
    );

    getVideoEmbedUrl(safeChanges.videoURL);
  }

  if ("thumbnailURL" in safeChanges) {
    safeChanges.thumbnailURL = validateThumbnailURL(
      safeChanges.thumbnailURL
    );
  }

  if ("creatorName" in safeChanges) {
    safeChanges.creatorName = validateText(
      safeChanges.creatorName,
      "Creator name",
      false,
      150
    );
  }

  if ("creatorEmail" in safeChanges) {
    safeChanges.creatorEmail = validateText(
      safeChanges.creatorEmail,
      "Creator email",
      false,
      254
    );

    if (
      safeChanges.creatorEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeChanges.creatorEmail)
    ) {
      throw new Error("Please enter a valid creator email.");
    }
  }

  if (!Object.keys(safeChanges).length) {
    throw new Error("No editable changes were provided.");
  }

  safeChanges.updatedAt = Date.now();

  const updatedVideo = {
    ...existing,
    ...safeChanges
  };

  if (existing.status === "published") {
    await update(ref(database), {
      [`videos/${videoId}`]: updatedVideo,
      [`publicVideos/${videoId}`]: buildPublicVideo(updatedVideo)
    });
  } else {
    await update(videoRef, safeChanges);
  }

  return true;
}

// =========================================
// DELETE VIDEO
// =========================================

export async function deleteVideo(videoId) {
  checkOwner();

  if (!videoId) {
    throw new Error("Video ID is required.");
  }

  const snapshot = await get(
    ref(database, `videos/${videoId}`)
  );

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  // Remove private and public copies together.
  await update(ref(database), {
    [`videos/${videoId}`]: null,
    [`publicVideos/${videoId}`]: null
  });

  return true;
}

// =========================================
// MIGRATE PUBLISHED VIDEOS
// =========================================

export async function migratePublishedVideos() {
  checkOwner();

  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) {
    return {
      migrated: 0,
      message: "No videos were found to migrate."
    };
  }

  const records = snapshot.val();
  const changes = {};
  let migrated = 0;

  for (const [videoId, video] of Object.entries(records)) {
    if (
      !video ||
      video.status !== "published" ||
      video.deleted === true
    ) {
      continue;
    }

    changes[`publicVideos/${videoId}`] = buildPublicVideo(video);
    migrated++;
  }

  if (migrated === 0) {
    return {
      migrated: 0,
      message: "No published videos needed migration."
    };
  }

  await update(ref(database), changes);

  return {
    migrated,
    message: `${migrated} published video(s) migrated successfully.`
  };
}

// =========================================
// RECORD VIDEO VIEW
// =========================================

export async function recordVideoView(videoId) {
  if (!videoId) return false;

  try {
    const publicRef = ref(
      database,
      `publicVideos/${videoId}/views`
    );

    const result = await runTransaction(
      publicRef,
      current => (Number(current) || 0) + 1
    );

    if (!result.committed) {
      return false;
    }

    // Mirror the count privately when permitted.
    try {
      await runTransaction(
        ref(database, `videos/${videoId}/views`),
        current => (Number(current) || 0) + 1
      );
    } catch (error) {
      console.warn("Private view count was not updated:", error);
    }

    return true;

  } catch (error) {
    console.warn("View count could not be updated:", error);
    return false;
  }
}

// =========================================
// LIKE / UNLIKE VIDEO
// =========================================

export async function likeVideo(videoId) {
  if (!videoId) {
    throw new Error("Video ID is required.");
  }

  if (!auth.currentUser) {
    throw new Error("Please log in to like videos.");
  }

  const publicVideo = await getVideoById(videoId);

  if (!publicVideo) {
    throw new Error("This video is unavailable.");
  }

  const uid = auth.currentUser.uid;

  const likeRef = ref(
    database,
    `videoLikes/${videoId}/${uid}`
  );

  const result = await runTransaction(
    likeRef,
    current => current ? null : true
  );

  if (!result.committed) {
    throw new Error("Could not update your like.");
  }

  const liked = result.snapshot.exists();

  // Update public and private aggregate counters.
  const counterUpdates = {};

  counterUpdates[`publicVideos/${videoId}/likes`] =
    Math.max(
      0,
      (Number(publicVideo.likes) || 0) + (liked ? 1 : -1)
    );

  counterUpdates[`videos/${videoId}/likes`] =
    Math.max(
      0,
      (Number(publicVideo.likes) || 0) + (liked ? 1 : -1)
    );

  try {
    await update(ref(database), counterUpdates);
  } catch (error) {
    console.warn("Like counter update failed:", error);
  }

  return liked;
}

// =========================================
// DOODSTREAM / VIDEO HOST URL HANDLING
// =========================================

export function getVideoEmbedUrl(videoURL) {
  if (!videoURL || typeof videoURL !== "string") {
    throw new Error("Video URL is missing.");
  }

  let url;

  try {
    url = new URL(videoURL.trim());
  } catch {
    throw new Error("Invalid video URL.");
  }

  if (url.protocol !== "https:") {
    throw new Error("Video links must use HTTPS.");
  }

  const hostname = url.hostname.toLowerCase();

  const doodDomains = [
    "playmogo.com",
    "doodstream.com",
    "dood.to",
    "dood.so",
    "dood.la",
    "dood.li",
    "dood.wf",
    "dood.re",
    "dood.watch",
    "dood.pm",
    "ds2play.com",
    "d000d.com",
    "d0o0d.com",
    "dooood.com"
  ];

  const isDoodDomain = doodDomains.some(domain =>
    hostname === domain ||
    hostname.endsWith("." + domain)
  );

  const isMy3Cloud =
    hostname === "my3cloud.com" ||
    hostname === "www.my3cloud.com";

  if (isDoodDomain || isMy3Cloud) {
    const match = url.pathname.match(
      /^\/(?:e|d)\/([a-z0-9_-]+)\/?$/i
    );

    if (!match) {
      throw new Error("Invalid video hosting embed link.");
    }

    return `https://${hostname}/e/${encodeURIComponent(match[1])}`;
  }

  throw new Error(
    "Unsupported video hosting website: " + hostname
  );
}
