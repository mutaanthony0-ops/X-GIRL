import { auth, database } from "./firebase.js";

import {
  ref,
  get,
  push,
  set,
  update,
  remove,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

/*
 * X GIRL VIDEO DATABASE
 * Firebase Realtime Database path: videos
 * Video files are hosted by DoodStream.
 */

// GET ALL PUBLISHED VIDEOS
export async function getVideos() {
  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) {
    return [];
  }

  const data = snapshot.val();

  return Object.entries(data)
    .map(([id, video]) => ({
      ...video,
      id
    }))
    .filter(video => {
      const status = String(video.status || "published").toLowerCase();

      return (
        status !== "deleted" &&
        status !== "draft" &&
        status !== "pending" &&
        status !== "rejected"
      );
    })
    .sort((a, b) => {
      return Number(b.createdAt || 0) -
             Number(a.createdAt || 0);
    });
}

// GET ONE VIDEO
export async function getVideoById(videoId) {
  if (!videoId) {
    throw new Error("Video ID is required.");
  }

  const snapshot = await get(
    ref(database, `videos/${videoId}`)
  );

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.val(),
    id: videoId
  };
}

// ADD A VIDEO RECORD
// The actual video file must first be uploaded to DoodStream.
export async function addVideo(videoData) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please sign in before adding a video.");
  }

  if (!videoData || !videoData.title || !videoData.videoURL) {
    throw new Error("Video title and DoodStream video URL are required.");
  }

  const videoRef = push(ref(database, "videos"));

  const video = {
    title: String(videoData.title).trim(),
    description: String(videoData.description || "").trim(),
    category: String(videoData.category || "General"),
    videoURL: String(videoData.videoURL).trim(),
    thumbnailURL: String(videoData.thumbnailURL || "").trim(),
    creatorId: user.uid,
    creatorEmail: user.email || "",
    status: "pending",
    views: 0,
    likes: 0,
    createdAt: Date.now()
  };

  await set(videoRef, video);

  return {
    id: videoRef.key,
    ...video
  };
}

// UPDATE VIDEO DETAILS
export async function updateVideo(videoId, changes) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please sign in first.");
  }

  if (!videoId || !changes) {
    throw new Error("Video information is missing.");
  }

  const snapshot = await get(
    ref(database, `videos/${videoId}`)
  );

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  const existing = snapshot.val();

  if (existing.creatorId !== user.uid) {
    throw new Error("You cannot edit this video.");
  }

  const safeChanges = {
    title: String(changes.title || existing.title).trim(),
    description: String(changes.description || existing.description || "").trim(),
    category: String(changes.category || existing.category || "General"),
    thumbnailURL: String(changes.thumbnailURL || existing.thumbnailURL || "").trim(),
    updatedAt: Date.now()
  };

  await update(
    ref(database, `videos/${videoId}`),
    safeChanges
  );

  return true;
}

// DELETE A VIDEO RECORD
export async function deleteVideo(videoId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please sign in first.");
  }

  const videoRef = ref(database, `videos/${videoId}`);
  const snapshot = await get(videoRef);

  if (!snapshot.exists()) {
    throw new Error("Video not found.");
  }

  if (snapshot.val().creatorId !== user.uid) {
    throw new Error("You cannot delete this video.");
  }

  await update(videoRef, {
    status: "deleted",
    deletedAt: Date.now()
  });

  return true;
}

// RECORD A VIDEO VIEW
export async function recordVideoView(videoId) {
  if (!videoId) return false;

  const viewsRef = ref(
    database,
    `videos/${videoId}/views`
  );

  const result = await runTransaction(viewsRef, current => {
    return (Number(current) || 0) + 1;
  });

  return result.committed;
}

// LIKE A VIDEO
// One like per signed-in user.
export async function likeVideo(videoId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Sign in to like this video.");
  }

  if (!videoId) {
    throw new Error("Video ID is required.");
  }

  const likeRef = ref(
    database,
    `videoLikes/${videoId}/${user.uid}`
  );

  const result = await runTransaction(likeRef, current => {
    return current ? undefined : true;
  });

  if (!result.committed) {
    return false;
  }

  await runTransaction(
    ref(database, `videos/${videoId}/likes`),
    current => (Number(current) || 0) + 1
  );

  return true;
}

// GET THE EMBED LINK FOR DOODSTREAM VIDEOS
export function getVideoEmbedUrl(videoURL) {
  if (!videoURL) return "";

  try {
    const parsed = new URL(videoURL);
    const host = parsed.hostname
      .replace(/^www\./i, "")
      .toLowerCase();

    const supportedHosts = [
      "doodstream.com",
      "dood.to",
      "dood.re",
      "dood.la",
      "dood.watch",
      "dood.pm"
    ];

    if (!supportedHosts.includes(host)) {
      return videoURL;
    }

    const match = parsed.pathname.match(
      /^\/(?:d|e)\/([^/?#]+)/i
    );

    if (!match) return videoURL;

    return `https://doodstream.com/e/${match[1]}`;

  } catch (error) {
    return videoURL;
  }
}
