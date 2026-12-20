
/* =========================================
   X GIRL — VIDEOS DATABASE
   DoodStream video and cover integration
   Firebase database connection
   Partnerships remain separate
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

const DOOD_HOSTS = new Set([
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

function requireOwner() {
  const user = auth.currentUser;

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Owner access required.");
  }

  return user;
}

function getHost(url) {
  return url.hostname.toLowerCase().replace(/^www\./, "");
}

export function getVideoLinkDetails(videoURL) {
  if (!videoURL || typeof videoURL !== "string") {
    throw new Error("Video URL is required.");
  }

  const url = new URL(videoURL.trim());

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port
  ) {
    throw new Error("Please provide a valid HTTPS video link.");
  }

  const host = getHost(url);
  const isDood = DOOD_HOSTS.has(host);

  const match = url.pathname.match(
    /^\/(?:e|d)\/([a-zA-Z0-9_-]+)\/?$/
  );

  const fileCode = isDood && match ? match[1] : "";

  if (isDood && !fileCode) {
    throw new Error("Invalid DoodStream video link.");
  }

  url.hash = "";

  const originalURL = url.href;

  let embedURL = originalURL;

  if (fileCode) {
    const embed = new URL(originalURL);
    embed.pathname = `/e/${fileCode}`;
    embedURL = embed.href;
  }

  return {
    provider: isDood ? "doodstream" : "external",
    host,
    fileCode,
    originalURL,
    embedURL
  };
}

/* =========================================
   DOODSTREAM COVER URL
========================================= */

export function getAutomaticCoverURL(videoURL) {
  try {
    const details = getVideoLinkDetails(videoURL);

    if (!details.fileCode) return "";

    return `https://img.doodcdn.io/thumbnails/${encodeURIComponent(details.fileCode)}.jpg`;
  } catch {
    return "";
  }
}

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

function resolveThumbnail(video, videoURL) {
  const saved = getStoredThumbnail(video);

  if (saved && /^https:\/\//i.test(saved)) {
    try {
      const savedURL = new URL(saved);
      if (savedURL.hostname !== new URL(videoURL).hostname ||
          savedURL.pathname !== new URL(videoURL).pathname) {
        return saved;
      }
    } catch {}
  }

  return getAutomaticCoverURL(videoURL);
}

function normalizeVideo(id, video = {}) {
  const videoURL = getStoredVideoURL(video);

  let details = {};

  try {
    details = getVideoLinkDetails(videoURL);
  } catch {}

  return {
    ...video,
    id,
    videoURL: details.originalURL || videoURL,
    embedURL: details.embedURL || videoURL,
    thumbnailURL: resolveThumbnail(video, videoURL),
    hostProvider: details.provider || video.hostProvider || "external",
    fileCode: details.fileCode || video.fileCode || ""
  };
}

/* =========================================
   PUBLIC VIDEO DATABASE
========================================= */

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

export async function getVideoById(videoId) {
  if (!videoId) return null;

  const snapshot = await get(
    ref(database, `publicVideos/${videoId}`)
  );

  if (!snapshot.exists()) return null;

  const video = snapshot.val();

  if (video.status !== "published" || video.deleted === true) {
    return null;
  }

  return normalizeVideo(videoId, video);
}

/* =========================================
   OWNER VIDEO MANAGEMENT
========================================= */

export async function getAllVideos() {
  requireOwner();

  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => normalizeVideo(id, video))
    .sort((a, b) =>
      (Number(b.createdAt) || 0) -
      (Number(a.createdAt) || 0)
    );
}

export async function addVideo(videoData = {}) {
  const owner = requireOwner();

  const title = String(videoData.title || "").trim();

  if (!title) throw new Error("Video title is required.");

  const details = getVideoLinkDetails(
    videoData.videoURL || videoData.videoUrl
  );

  const thumbnailURL = resolveThumbnail(
    videoData,
    details.originalURL
  );

  const now = Date.now();
  const videoRef = push(ref(database, "videos"));

  await set(videoRef, {
    title,
    description: videoData.description || "",
    category: videoData.category || "",
    videoURL: details.originalURL,
    embedURL: details.embedURL,
    thumbnailURL,
    hostProvider: details.provider,
    fileCode: details.fileCode,
    creatorName: videoData.creatorName || "X GIRL",
    creatorEmail: videoData.creatorEmail || "",
    creatorId: owner.uid,
    views: 0,
    likes: 0,
    status: "pending",
    deleted: false,
    createdAt: now,
    updatedAt: now
  });

  return videoRef.key;
}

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
    thumbnailURL: resolveThumbnail(video, details.originalURL),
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

export async function publishVideo(videoId) {
  requireOwner();

  const snapshot = await get(ref(database, `videos/${videoId}`));

  if (!snapshot.exists()) throw new Error("Video not found.");

  const video = snapshot.val();

  if (video.deleted === true) {
    throw new Error("This video has been deleted.");
  }

  const publicVideo = buildPublicVideo(video);

  await update(ref(database), {
    [`videos/${videoId}/status`]: "published",
    [`videos/${videoId}/thumbnailURL`]: publicVideo.thumbnailURL,
    [`videos/${videoId}/embedURL`]: publicVideo.embedURL,
    [`videos/${videoId}/updatedAt`]: Date.now(),
    [`publicVideos/${videoId}`]: publicVideo
  });

  return true;
}

export async function updateVideo(videoId, changes = {}) {
  requireOwner();

  const snapshot = await get(ref(database, `videos/${videoId}`));

  if (!snapshot.exists()) throw new Error("Video not found.");

  const existing = snapshot.val();
  const updated = { ...existing, ...changes };

  const details = getVideoLinkDetails(
    getStoredVideoURL(updated)
  );

  updated.videoURL = details.originalURL;
  updated.embedURL = details.embedURL;
  updated.hostProvider = details.provider;
  updated.fileCode = details.fileCode;
  updated.thumbnailURL = resolveThumbnail(
    updated,
    details.originalURL
  );
  updated.updatedAt = Date.now();

  const updates = {
    [`videos/${videoId}`]: updated
  };

  if (existing.status === "published") {
    updates[`publicVideos/${videoId}`] =
      buildPublicVideo(updated);
  }

  await update(ref(database), updates);

  return true;
}

export async function deleteVideo(videoId) {
  requireOwner();

  await update(ref(database), {
    [`videos/${videoId}`]: null,
    [`publicVideos/${videoId}`]: null
  });

  return true;
}

/* =========================================
   MIGRATE PUBLISHED VIDEOS
========================================= */

export async function migratePublishedVideos() {
  requireOwner();

  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) {
    return { migrated: 0, skipped: 0 };
  }

  const updates = {};
  let migrated = 0;
  let skipped = 0;

  for (const [id, video] of Object.entries(snapshot.val())) {
    if (
      !video ||
      video.status !== "published" ||
      video.deleted === true
    ) continue;

    try {
      updates[`publicVideos/${id}`] =
        buildPublicVideo(video);
      migrated++;
    } catch {
      skipped++;
    }
  }

  if (migrated) {
    await update(ref(database), updates);
  }

  return { migrated, skipped };
}

/* =========================================
   VIDEO VIEWS
========================================= */

export async function recordVideoView(videoId) {
  if (!videoId) return false;

  try {
    const result = await runTransaction(
      ref(database, `publicVideos/${videoId}/views`),
      current => (Number(current) || 0) + 1
    );

    return result.committed;
  } catch (error) {
    console.error("Video view error:", error);
    return false;
  }
}

/* =========================================
   VIDEO LIKES
========================================= */

export async function likeVideo(videoId) {
  if (!auth.currentUser) {
    throw new Error("Please log in to like videos.");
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
    throw new Error("Unable to update like.");
  }

  const liked = result.snapshot.exists();

  await runTransaction(
    ref(database, `publicVideos/${videoId}/likes`),
    current => Math.max(
      0,
      (Number(current) || 0) + (liked ? 1 : -1)
    )
  );

  return liked;
}
