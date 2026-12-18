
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

function requireOwner() {
  const user = auth.currentUser;

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Owner account required.");
  }

  return user;
}

function publicVideoData(video) {
  const data = { ...video };

  delete data.creatorEmail;
  delete data.creatorId;
  delete data.createdBy;
  delete data.ownerUid;

  data.status = "published";

  data.videoURL = data.videoURL || data.videoUrl || "";
  data.thumbnailURL =
    data.thumbnailURL ||
    data.thumbnailUrl ||
    data.thumbnail ||
    data.coverURL ||
    data.coverUrl ||
    "";

  return data;
}

export async function migratePublishedVideos() {
  requireOwner();

  const source = await get(ref(database, "videos"));

  if (!source.exists()) {
    return { copied: 0, message: "No existing videos found." };
  }

  let copied = 0;

  for (const [id, video] of Object.entries(source.val())) {
    if (!video || video.status !== "published") continue;

    const destination = ref(database, `publicVideos/${id}`);
    const existing = await get(destination);

    if (existing.exists()) continue;

    await set(destination, publicVideoData(video));
    copied++;
  }

  return {
    copied,
    message: `${copied} published video records copied.`
  };
}

export async function getVideos() {
  const snapshot = await get(ref(database, "publicVideos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({
      ...video,
      id,
      videoURL: video.videoURL || video.videoUrl || "",
      thumbnailURL:
        video.thumbnailURL ||
        video.thumbnailUrl ||
        video.thumbnail ||
        video.coverURL ||
        video.coverUrl ||
        ""
    }))
    .filter(video =>
      video.status === "published" &&
      video.deleted !== true
    )
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getVideoById(id) {
  const snapshot = await get(ref(database, `publicVideos/${id}`));

  if (!snapshot.exists()) return null;

  const video = snapshot.val();

  return {
    ...video,
    id,
    videoURL: video.videoURL || video.videoUrl || ""
  };
}

export async function getAllVideos() {
  requireOwner();

  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({
      ...video,
      id,
      videoURL: video.videoURL || video.videoUrl || ""
    }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function addVideo(video) {
  requireOwner();

  const newRef = push(ref(database, "videos"));

  await set(newRef, {
    ...video,
    status: "pending",
    createdAt: Date.now(),
    createdBy: OWNER_UID
  });

  return newRef.key;
}

export async function publishVideo(id) {
  requireOwner();

  const snapshot = await get(ref(database, `videos/${id}`));

  if (!snapshot.exists()) {
    throw new Error("Video record not found.");
  }

  const video = snapshot.val();

  await update(ref(database, `videos/${id}`), {
    status: "published"
  });

  await set(
    ref(database, `publicVideos/${id}`),
    publicVideoData(video)
  );

  return true;
}

export async function updateVideo(id, changes) {
  requireOwner();

  const allowed = [
    "title",
    "description",
    "category",
    "thumbnail",
    "thumbnailURL",
    "thumbnailUrl",
    "coverURL",
    "coverUrl",
    "videoURL",
    "videoUrl",
    "creatorName"
  ];

  const safeChanges = {};

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(changes, key)) {
      safeChanges[key] = changes[key];
    }
  }

  await update(ref(database, `videos/${id}`), safeChanges);

  const current = await get(ref(database, `videos/${id}`));

  if (current.exists() && current.val().status === "published") {
    await set(
      ref(database, `publicVideos/${id}`),
      publicVideoData(current.val())
    );
  }

  return true;
}

export async function deleteVideo(id) {
  requireOwner();

  await remove(ref(database, `videos/${id}`));
  await remove(ref(database, `publicVideos/${id}`));

  return true;
}

export async function recordVideoView(id) {
  if (!id) return;

  try {
    await runTransaction(
      ref(database, `publicVideos/${id}/views`),
      current => (current || 0) + 1
    );
  } catch (error) {
    console.warn("Could not record video view:", error);
  }
}

export async function likeVideo(id) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please sign in to like videos.");
  }

  const likeRef = ref(database, `videoLikes/${id}/${user.uid}`);

  const result = await runTransaction(likeRef, current => {
    return current ? null : true;
  });

  return result.snapshot.val() === true;
}

export function getVideoEmbedUrl(value) {
  if (!value) {
    throw new Error("Video URL is missing.");
  }

  let parsed;

  try {
    parsed = new URL(value.trim());
  } catch {
    throw new Error("Invalid video URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Video links must use HTTPS.");
  }

  const host = parsed.hostname.toLowerCase();

  // My3Cloud embedded videos
  if (host === "my3cloud.com" || host === "www.my3cloud.com") {
    if (!/^\/e\/[a-zA-Z0-9_-]+\/?$/.test(parsed.pathname)) {
      throw new Error("Unsupported My3Cloud link format.");
    }

    return `https://my3cloud.com${parsed.pathname}`;
  }

  // DoodStream embedded videos
  if (
    host === "doodstream.com" ||
    host.endsWith(".doodstream.com") ||
    host === "dood.watch" ||
    host.endsWith(".dood.watch")
  ) {
    if (!/^\/(e|d)\/[a-zA-Z0-9_-]+\/?$/.test(parsed.pathname)) {
      throw new Error("Unsupported DoodStream link format.");
    }

    return parsed.href;
  }

  throw new Error("Unsupported video hosting provider.");
}
