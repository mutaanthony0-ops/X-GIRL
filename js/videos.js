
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

function getStoredVideoURL(video) {
  return video?.videoURL || video?.videoUrl || "";
}

function getStoredThumbnail(video) {
  return video?.thumbnailURL ||
    video?.thumbnailUrl ||
    video?.coverURL ||
    video?.coverUrl ||
    video?.thumbnail ||
    "";
}

export async function getVideos() {
  const snapshot = await get(ref(database, "publicVideos"));
  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({
      id,
      ...video,
      videoURL: getStoredVideoURL(video),
      thumbnailURL: getStoredThumbnail(video)
    }))
    .filter(video =>
      video.status === "published" &&
      video.deleted !== true
    )
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getVideoById(videoId) {
  const snapshot = await get(ref(database, `publicVideos/${videoId}`));

  if (!snapshot.exists()) return null;

  const video = snapshot.val();

  if (video.status !== "published" || video.deleted === true) {
    return null;
  }

  return {
    id: videoId,
    ...video,
    videoURL: getStoredVideoURL(video),
    thumbnailURL: getStoredThumbnail(video)
  };
}

export async function getAllVideos() {
  checkOwner();

  const snapshot = await get(ref(database, "videos"));
  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({
      id,
      ...video,
      videoURL: getStoredVideoURL(video),
      thumbnailURL: getStoredThumbnail(video)
    }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function addVideo(videoData) {
  checkOwner();

  const videoURL = getStoredVideoURL(videoData);

  if (!videoData?.title || !videoURL) {
    throw new Error("Video title and video link are required.");
  }

  const videoId = crypto.randomUUID();

  const privateVideo = {
    title: videoData.title,
    description: videoData.description || "",
    category: videoData.category || "",
    videoURL,
    thumbnailURL: getStoredThumbnail(videoData),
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

export async function publishVideo(videoId) {
  checkOwner();

  const snapshot = await get(ref(database, `videos/${videoId}`));

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  const video = snapshot.val();

  const publicVideo = {
    title: video.title || "",
    description: video.description || "",
    category: video.category || "",
    videoURL: getStoredVideoURL(video),
    thumbnailURL: getStoredThumbnail(video),
    creatorName: video.creatorName || "X GIRL",
    views: video.views || 0,
    likes: video.likes || 0,
    status: "published",
    deleted: false,
    createdAt: video.createdAt || Date.now()
  };

  await update(ref(database, `videos/${videoId}`), {
    status: "published"
  });

  await set(ref(database, `publicVideos/${videoId}`), publicVideo);
}

export async function updateVideo(videoId, changes) {
  checkOwner();

  if (!videoId || !changes) {
    throw new Error("Video information is missing.");
  }

  const safeChanges = { ...changes };

  delete safeChanges.id;
  delete safeChanges.creatorEmail;
  delete safeChanges.creatorId;
  delete safeChanges.views;
  delete safeChanges.likes;
  delete safeChanges.createdAt;
  delete safeChanges.status;
  delete safeChanges.deleted;

  if (safeChanges.videoUrl && !safeChanges.videoURL) {
    safeChanges.videoURL = safeChanges.videoUrl;
    delete safeChanges.videoUrl;
  }

  if (safeChanges.thumbnailUrl && !safeChanges.thumbnailURL) {
    safeChanges.thumbnailURL = safeChanges.thumbnailUrl;
    delete safeChanges.thumbnailUrl;
  }

  await update(ref(database, `videos/${videoId}`), safeChanges);

  const snapshot = await get(ref(database, `videos/${videoId}`));

  if (!snapshot.exists()) return;

  const video = snapshot.val();

  if (video.status === "published") {
    await set(ref(database, `publicVideos/${videoId}`), {
      title: video.title || "",
      description: video.description || "",
      category: video.category || "",
      videoURL: getStoredVideoURL(video),
      thumbnailURL: getStoredThumbnail(video),
      creatorName: video.creatorName || "X GIRL",
      views: video.views || 0,
      likes: video.likes || 0,
      status: "published",
      deleted: false,
      createdAt: video.createdAt || Date.now()
    });
  }
}

export async function deleteVideo(videoId) {
  checkOwner();

  await remove(ref(database, `videos/${videoId}`));
  await remove(ref(database, `publicVideos/${videoId}`));
}

export async function recordVideoView(videoId) {
  if (!videoId) return;

  try {
    await runTransaction(
      ref(database, `videos/${videoId}/views`),
      current => (current || 0) + 1
    );

    await runTransaction(
      ref(database, `publicVideos/${videoId}/views`),
      current => (current || 0) + 1
    );
  } catch (error) {
    console.warn("View count could not be updated:", error);
  }
}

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
    hostname === domain || hostname.endsWith("." + domain)
  );

  if (isDoodDomain) {
    const match = url.pathname.match(/^\/(?:e|d)\/([a-z0-9_-]+)\/?$/i);

    if (!match) {
      throw new Error("Invalid DoodStream embed link.");
    }

    return `https://${hostname}/e/${encodeURIComponent(match[1])}`;
  }

  if (
    hostname === "my3cloud.com" ||
    hostname === "www.my3cloud.com"
  ) {
    const match = url.pathname.match(/^\/(?:e|d)\/([a-z0-9_-]+)\/?$/i);

    if (!match) {
      throw new Error("Invalid My3Cloud embed link.");
    }

    return `https://my3cloud.com/e/${encodeURIComponent(match[1])}`;
  }

  throw new Error("Unsupported video hosting website: " + hostname);
}
