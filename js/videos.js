
import { auth, database } from "./firebase.js";
import { OWNER_UID } from "./owner.js";

import {
  ref,
  get,
  set,
  update,
  remove,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

function checkOwner() {
  if (!auth.currentUser || auth.currentUser.uid !== OWNER_UID) {
    throw new Error("Owner access required.");
  }
}

// Public visitors see published videos only.
export async function getVideos() {
  const snapshot = await get(ref(database, "publicVideos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({ id, ...video }))
    .filter(video => video.status === "published" && video.deleted !== true)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Get one published public video.
export async function getVideoById(videoId) {
  const snapshot = await get(ref(database, `publicVideos/${videoId}`));

  if (!snapshot.exists()) return null;

  const video = snapshot.val();

  if (video.status !== "published" || video.deleted === true) return null;

  return { id: videoId, ...video };
}

// Owner: read all private video records.
export async function getAllVideos() {
  checkOwner();

  const snapshot = await get(ref(database, "videos"));
  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({ id, ...video }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Owner: create a private video record.
export async function addVideo(videoData) {
  checkOwner();

  if (!videoData?.title || !videoData?.videoURL) {
    throw new Error("Video title and DoodStream link are required.");
  }

  const videoId = crypto.randomUUID();

  const privateVideo = {
    title: videoData.title,
    description: videoData.description || "",
    category: videoData.category || "",
    videoURL: videoData.videoURL,
    thumbnailURL: videoData.thumbnailURL || "",
    creatorName: videoData.creatorName || "X GIRL",
    creatorEmail: videoData.creatorEmail || "",
    creatorId: videoData.creatorId || "",
    views: 0,
    likes: 0,
    status: "pending",
    deleted: false,
    createdAt: Date.now()
  };

  await set(ref(database, `videos/${videoId}`), privateVideo);
  return videoId;
}

// Owner: publish a video without exposing private creator details.
export async function publishVideo(videoId) {
  checkOwner();

  const snapshot = await get(ref(database, `videos/${videoId}`));
  if (!snapshot.exists()) throw new Error("Video not found.");

  const video = snapshot.val();

  const publicVideo = {
    title: video.title || "",
    description: video.description || "",
    category: video.category || "",
    videoURL: video.videoURL || "",
    thumbnailURL: video.thumbnailURL || "",
    creatorName: video.creatorName || "X GIRL",
    views: video.views || 0,
    likes: video.likes || 0,
    status: "published",
    createdAt: video.createdAt || Date.now()
  };

  await update(ref(database, `videos/${videoId}`), {
    status: "published"
  });

  await set(ref(database, `publicVideos/${videoId}`), publicVideo);
}

// Owner: update private video and synchronize public details.
export async function updateVideo(videoId, changes) {
  checkOwner();

  if (!videoId || !changes) throw new Error("Video information is missing.");

  const safeChanges = { ...changes };
  delete safeChanges.id;

  await update(ref(database, `videos/${videoId}`), safeChanges);

  const snapshot = await get(ref(database, `videos/${videoId}`));
  if (!snapshot.exists()) return;

  const video = snapshot.val();

  if (video.status === "published") {
    const publicVideo = {
      title: video.title || "",
      description: video.description || "",
      category: video.category || "",
      videoURL: video.videoURL || "",
      thumbnailURL: video.thumbnailURL || "",
      creatorName: video.creatorName || "X GIRL",
      views: video.views || 0,
      likes: video.likes || 0,
      status: "published",
      createdAt: video.createdAt || Date.now()
    };

    await set(ref(database, `publicVideos/${videoId}`), publicVideo);
  }
}

// Owner: remove private and public copies.
export async function deleteVideo(videoId) {
  checkOwner();

  await remove(ref(database, `videos/${videoId}`));
  await remove(ref(database, `publicVideos/${videoId}`));
}

// Record view count in private owner record.
export async function recordVideoView(videoId) {
  if (!videoId || !auth.currentUser || auth.currentUser.uid !== OWNER_UID) {
    return;
  }

  await runTransaction(
    ref(database, `videos/${videoId}/views`),
    current => (current || 0) + 1
  );
}

// Like/unlike a video. Login is required.
export async function likeVideo(videoId) {
  if (!auth.currentUser) {
    throw new Error("Please log in to like videos.");
  }

  const uid = auth.currentUser.uid;
  const likeRef = ref(database, `videoLikes/${videoId}/${uid}`);
  const snapshot = await get(likeRef);

  if (snapshot.exists()) {
    await remove(likeRef);
    return false;
  }

  await set(likeRef, true);
  return true;
}

// Convert supported DoodStream links to embed links.
export function getVideoEmbedUrl(videoURL) {
  if (!videoURL) return "";

  try {
    const url = new URL(videoURL);
    const allowedDomains = [
      "doodstream.com",
      "dood.to",
      "dood.re",
      "dood.la",
      "dood.watch",
      "dood.pm"
    ];

    const hostname = url.hostname.toLowerCase();

    if (!allowedDomains.some(domain =>
      hostname === domain || hostname.endsWith("." + domain)
    )) return "";

    const match = url.pathname.match(/\/(?:d|e)\/([^/]+)/);

    return match
      ? `https://doodstream.com/e/${match[1]}`
      : url.href;

  } catch {
    return "";
  }
}
