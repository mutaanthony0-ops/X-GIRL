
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
    throw new Error("Only the authorized owner can manage videos.");
  }
}

// Get public videos
export async function getVideos() {
  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) return [];

  const data = snapshot.val();

  return Object.entries(data)
    .map(([id, video]) => ({
      id,
      ...video
    }))
    .filter(video =>
      video.status === "published" &&
      video.deleted !== true
    )
    .sort((a, b) =>
      (b.createdAt || 0) - (a.createdAt || 0)
    )
    .map(video => {
      // Never expose creator email or private account details.
      const {
        creatorEmail,
        creatorId,
        ...publicVideo
      } = video;

      return publicVideo;
    });
}

// Get one video
export async function getVideoById(videoId) {
  const snapshot = await get(ref(database, `videos/${videoId}`));

  if (!snapshot.exists()) return null;

  const video = snapshot.val();

  if (video.status !== "published" || video.deleted === true) {
    return null;
  }

  const {
    creatorEmail,
    creatorId,
    ...publicVideo
  } = video;

  return {
    id: videoId,
    ...publicVideo
  };
}

// Add a video
export async function addVideo(videoData) {
  checkOwner();

  if (!videoData || !videoData.title || !videoData.videoURL) {
    throw new Error("Video title and video link are required.");
  }

  const videoId = crypto.randomUUID();

  const newVideo = {
    title: videoData.title,
    description: videoData.description || "",
    category: videoData.category || "",
    videoURL: videoData.videoURL,
    thumbnailURL: videoData.thumbnailURL || "",
    creatorName: videoData.creatorName || "X GIRL",
    views: 0,
    likes: 0,
    status: "pending",
    deleted: false,
    createdAt: Date.now()
  };

  await set(ref(database, `videos/${videoId}`), newVideo);

  return videoId;
}

// Update a video
export async function updateVideo(videoId, changes) {
  checkOwner();

  if (!videoId || !changes) {
    throw new Error("Video information is missing.");
  }

  const safeChanges = { ...changes };

  delete safeChanges.creatorEmail;
  delete safeChanges.creatorId;
  delete safeChanges.id;

  await update(ref(database, `videos/${videoId}`), safeChanges);
}

// Delete a video
export async function deleteVideo(videoId) {
  checkOwner();

  await remove(ref(database, `videos/${videoId}`));
}

// Record a view
export async function recordVideoView(videoId) {
  if (!videoId) return;

  try {
    await runTransaction(
      ref(database, `videos/${videoId}/views`),
      current => (current || 0) + 1
    );
  } catch (error) {
    console.warn("View count could not be updated:", error);
  }
}

// Like a video
export async function likeVideo(videoId) {
  if (!auth.currentUser) {
    throw new Error("Please log in to like videos.");
  }

  const uid = auth.currentUser.uid;

  const likeRef = ref(
    database,
    `videoLikes/${videoId}/${uid}`
  );

  const snapshot = await get(likeRef);

  if (snapshot.exists()) {
    await remove(likeRef);
    return false;
  }

  await set(likeRef, true);
  return true;
}

// Convert DoodStream links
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
    )) {
      return "";
    }

    const match = url.pathname.match(/\/(?:d|e)\/([^/]+)/);

    if (!match) return videoURL;

    return `https://doodstream.com/e/${match[1]}`;

  } catch (error) {
    return "";
  }
}
