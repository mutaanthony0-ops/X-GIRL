
/* =========================================
   X GIRL — VIDEO DATABASE & PLAYBACK
   Automatic multi-platform video link support
   DoodStream remains supported as a primary host
   Partnerships remain completely separate
========================================= */

import { auth, database } from "./firebase.js";
import { OWNER_UID } from "./owner.js";

import {
  ref,
  get,
  set,
  update,
  push,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

// =========================================
// KNOWN DOODSTREAM HOSTS
// Only used for DoodStream-specific conversion.
// Other valid video hosts are accepted automatically.
// =========================================

const DOODSTREAM_HOSTS = new Set([
  "doodstream.com",
  "dood.stream",
  "dood.to",
  "dood.la",
  "dood.so",
  "dood.li",
  "dood.wf",
  "dood.re",
  "dood.watch",
  "dood.pm",
  "dood.work",
  "ds2play.com",
  "d000d.com",
  "d0o0d.com",
  "dooood.com"
]);

function getCleanHostname(hostname) {
  return String(hostname || "")
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^www\./, "");
}

function isDoodStreamHost(hostname) {
  const host = getCleanHostname(hostname);

  return DOODSTREAM_HOSTS.has(host) ||
    [...DOODSTREAM_HOSTS].some(
      domain => host.endsWith("." + domain)
    );
}

// =========================================
// SECURITY
// =========================================

function checkOwner() {
  const user = auth.currentUser;

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Owner access required.");
  }

  return user;
}

// =========================================
// AUTOMATIC VIDEO LINK RECOGNITION
// =========================================

export function getVideoLinkDetails(videoURL) {
  if (
    typeof videoURL !== "string" ||
    !videoURL.trim()
  ) {
    throw new Error("A video link is required.");
  }

  let url;

  try {
    url = new URL(videoURL.trim());
  } catch {
    throw new Error("Please enter a valid video URL.");
  }

  if (url.protocol !== "https:") {
    throw new Error("Video links must use HTTPS.");
  }

  if (url.username || url.password) {
    throw new Error(
      "Video links containing login credentials are not accepted."
    );
  }

  if (url.port) {
    throw new Error("Custom video link ports are not accepted.");
  }

  if (!url.hostname || !url.hostname.includes(".")) {
    throw new Error("The video link has an invalid host.");
  }

  // Remove fragments but preserve query parameters.
  url.hash = "";

  const originalURL = url.href;
  const hostname = getCleanHostname(url.hostname);

  const pathMatch = url.pathname.match(
    /^\/(e|d)\/([a-zA-Z0-9_-]+)\/?$/i
  );

  let embedURL = originalURL;
  let fileCode = "";
  let linkType = "direct";
  let provider = "external";

  if (isDoodStreamHost(hostname)) {
    provider = "doodstream";
  }

  if (pathMatch) {
    linkType = pathMatch[1].toLowerCase();
    fileCode = pathMatch[2];

    // Convert DoodStream download links to embed links.
    // Do not apply this conversion to unrelated platforms.
    if (provider === "doodstream") {
      const embed = new URL(originalURL);
      embed.pathname = `/e/${fileCode}`;
      embedURL = embed.href;
    }
  }

  // Generic hosts are accepted without requiring
  // their domains to be added to a fixed list.
  // Their original URL is used as the iframe address.
  return {
    provider,
    fileCode,
    originalURL,
    embedURL,
    host: hostname,
    linkType
  };
}

// Backward-compatible export for existing files.
// Despite the old name, this now recognizes other hosts too.
export function getDoodStreamDetails(videoURL) {
  return getVideoLinkDetails(videoURL);
}

export function getVideoEmbedUrl(videoURL) {
  return getVideoLinkDetails(videoURL).embedURL;
}

// =========================================
// DATA HELPERS
// =========================================

function getStoredVideoURL(video) {
  return (
    video?.videoURL ||
    video?.videoUrl ||
    video?.embedURL ||
    video?.embedUrl ||
    ""
  );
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

function normalizeVideo(id, video = {}) {
  const storedURL = getStoredVideoURL(video);

  let details = null;

  try {
    details = getVideoLinkDetails(storedURL);
  } catch {
    // Keep the stored URL visible to the owner.
    // Invalid links can be corrected in Video Management.
  }

  return {
    ...video,
    id,

    videoURL: details?.originalURL || storedURL,

    thumbnailURL: getStoredThumbnail(video),

    hostProvider:
      details?.provider ||
      video.hostProvider ||
      "external",

    fileCode:
      details?.fileCode ||
      video.fileCode ||
      "",

    embedURL:
      details?.embedURL ||
      video.embedURL ||
      video.embedUrl ||
      storedURL
  };
}

function validateText(
  value,
  field,
  required = false,
  maxLength = 5000
) {
  const text = typeof value === "string"
    ? value.trim()
    : "";

  if (required && !text) {
    throw new Error(`${field} is required.`);
  }

  if (text.length > maxLength) {
    throw new Error(`${field} is too long.`);
  }

  return text;
}

function validateThumbnailURL(value) {
  const text = validateText(
    value,
    "Thumbnail URL",
    false,
    2000
  );

  if (!text) return "";

  let url;

  try {
    url = new URL(text);
  } catch {
    throw new Error("Please enter a valid thumbnail URL.");
  }

  if (
    url.protocol !== "https:" &&
    url.protocol !== "http:"
  ) {
    throw new Error(
      "Thumbnail links must use HTTP or HTTPS."
    );
  }

  return url.href;
}

// =========================================
// PUBLIC VIDEO DATA
// =========================================

function buildPublicVideo(video) {
  const details = getVideoLinkDetails(
    getStoredVideoURL(video)
  );

  return {
    title: video.title || "",
    description: video.description || "",
    category: video.category || "",

    videoURL: details.originalURL,
    embedURL: details.embedURL,

    thumbnailURL: getStoredThumbnail(video),

    hostProvider: details.provider,
    fileCode: details.fileCode,

    creatorName: video.creatorName || "X GIRL",

    views: Number(video.views) || 0,
    likes: Number(video.likes) || 0,

    status: "published",
    deleted: false,

    createdAt: Number(video.createdAt) || Date.now()
  };
}

// =========================================
// PUBLIC VIDEO GALLERY
// =========================================

export async function getVideos() {
  const snapshot = await get(
    ref(database, "publicVideos")
  );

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

  const snapshot = await get(
    ref(database, "videos")
  );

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
  const owner = checkOwner();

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

  const details = getVideoLinkDetails(videoURL);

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

  const now = Date.now();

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

    videoURL: details.originalURL,
    embedURL: details.embedURL,

    thumbnailURL,

    hostProvider: details.provider,
    fileCode: details.fileCode,

    creatorName: validateText(
      videoData.creatorName || "X GIRL",
      "Creator name",
      false,
      150
    ),

    creatorEmail,
    creatorId: owner.uid,

    views: 0,
    likes: 0,

    status: "pending",
    deleted: false,

    createdAt: now,
    updatedAt: now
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
  const now = Date.now();

  await update(ref(database), {
    [`videos/${videoId}/status`]: "published",
    [`videos/${videoId}/hostProvider`]: publicVideo.hostProvider,
    [`videos/${videoId}/fileCode`]: publicVideo.fileCode,
    [`videos/${videoId}/embedURL`]: publicVideo.embedURL,
    [`videos/${videoId}/updatedAt`]: now,
    [`publicVideos/${videoId}`]: publicVideo
  });

  return true;
}

// =========================================
// UPDATE VIDEO
// =========================================

export async function updateVideo(videoId, changes = {}) {
  checkOwner();

  if (
    !videoId ||
    !changes ||
    typeof changes !== "object" ||
    Array.isArray(changes)
  ) {
    throw new Error("Video information is missing.");
  }

  const videoRef = ref(database, `videos/${videoId}`);
  const snapshot = await get(videoRef);

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  const existing = snapshot.val();
  const safeChanges = {};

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

  if (
    "thumbnailUrl" in changes &&
    !("thumbnailURL" in changes)
  ) {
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

    const details = getVideoLinkDetails(
      safeChanges.videoURL
    );

    safeChanges.videoURL = details.originalURL;
    safeChanges.embedURL = details.embedURL;
    safeChanges.hostProvider = details.provider;
    safeChanges.fileCode = details.fileCode;

  } else {
    const details = getVideoLinkDetails(
      getStoredVideoURL(existing)
    );

    safeChanges.embedURL = details.embedURL;
    safeChanges.hostProvider = details.provider;
    safeChanges.fileCode = details.fileCode;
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
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        safeChanges.creatorEmail
      )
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
    const publicVideo = buildPublicVideo(updatedVideo);

    await update(ref(database), {
      [`videos/${videoId}`]: updatedVideo,
      [`publicVideos/${videoId}`]: publicVideo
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

  const snapshot = await get(
    ref(database, "videos")
  );

  if (!snapshot.exists()) {
    return {
      migrated: 0,
      skipped: 0,
      message: "No videos were found to migrate."
    };
  }

  const records = snapshot.val();
  const changes = {};

  let migrated = 0;
  let skipped = 0;

  for (const [videoId, video] of Object.entries(records)) {
    if (
      !video ||
      video.status !== "published" ||
      video.deleted === true
    ) {
      continue;
    }

    try {
      changes[`publicVideos/${videoId}`] =
        buildPublicVideo(video);

      migrated++;

    } catch (error) {
      skipped++;

      console.warn(
        `Video ${videoId} was not migrated:`,
        error.message
      );
    }
  }

  if (migrated > 0) {
    await update(ref(database), changes);
  }

  return {
    migrated,
    skipped,
    message:
      `${migrated} video(s) migrated. ` +
      `${skipped} video(s) skipped because their links are invalid.`
  };
}

// =========================================
// RECORD PLAYER OPEN
// =========================================

export async function recordVideoView(videoId) {
  if (!videoId) return false;

  try {
    const result = await runTransaction(
      ref(database, `publicVideos/${videoId}/views`),
      current => (Number(current) || 0) + 1
    );

    if (!result.committed) return false;

    try {
      await runTransaction(
        ref(database, `videos/${videoId}/views`),
        current => (Number(current) || 0) + 1
      );
    } catch (error) {
      console.warn(
        "Private view counter update failed:",
        error
      );
    }

    return true;

  } catch (error) {
    console.warn("View counter update failed:", error);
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

  try {
    await runTransaction(
      ref(database, `publicVideos/${videoId}/likes`),
      current => Math.max(
        0,
        (Number(current) || 0) + (liked ? 1 : -1)
      )
    );
  } catch (error) {
    console.warn(
      "Public like counter update failed:",
      error
    );
  }

  try {
    await runTransaction(
      ref(database, `videos/${videoId}/likes`),
      current => Math.max(
        0,
        (Number(current) || 0) + (liked ? 1 : -1)
      )
    );
  } catch (error) {
    console.warn(
      "Private like counter update failed:",
      error
    );
  }

  return liked;
}
