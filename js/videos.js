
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

function requireOwner() {
  const user = auth.currentUser;

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Owner account required.");
  }

  return user;
}

function publicVideoData(video) {
  const data = { ...video };

  // Never expose private owner or creator identifiers.
  delete data.creatorEmail;
  delete data.creatorId;
  delete data.createdBy;
  delete data.ownerUid;

  data.status = "published";

  if (!data.thumbnailURL && data.thumbnail) {
    data.thumbnailURL = data.thumbnail;
  }

  return data;
}

export async function migratePublishedVideos() {
  requireOwner();

  const source = await get(ref(database, "videos"));

  if (!source.exists()) {
    return { copied: 0, message: "No existing videos found." };
  }

  const records = source.val();
  let copied = 0;

  for (const [id, video] of Object.entries(records)) {
    if (!video || video.status !== "published") {
      continue;
    }

    const destination = ref(database, `publicVideos/${id}`);
    const existing = await get(destination);

    // Preserve an existing public record; do not overwrite it.
    if (existing.exists()) {
      continue;
    }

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
    .map(([id, video]) => ({ ...video, id }))
    .filter(video =>
      video &&
      video.status === "published" &&
      video.deleted !== true
    )
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getVideoById(id) {
  const snapshot = await get(ref(database, `publicVideos/${id}`));

  if (!snapshot.exists()) return null;

  return { ...snapshot.val(), id };
}

export async function getAllVideos() {
  requireOwner();

  const snapshot = await get(ref(database, "videos"));

  if (!snapshot.exists()) return [];

  return Object.entries(snapshot.val())
    .map(([id, video]) => ({ ...video, id }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function addVideo(video) {
  requireOwner();

  const { push } = await import(
    "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js"
  );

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

export function getVideoEmbedUrl(url) {
  if (!url) return "";

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    if (
      host === "doodstream.com" ||
      host.endsWith(".doodstream.com") ||
      host === "dood.watch" ||
      host.endsWith(".dood.watch")
    ) {
      return url;
    }

    return "";
  } catch {
    return "";
  }
}
