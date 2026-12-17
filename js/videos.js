
import {
  addRecord,
  readData,
  updateData,
  deleteData,
  getLatestRecords
} from "./database.js";

import { uploadFile } from "./storage.js";

import { auth } from "./firebase.js";

// Upload and publish a video record
export async function publishVideo(file, details, onProgress) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  if (!file || !file.type.startsWith("video/")) {
    throw new Error("Please select a valid video.");
  }

  const uploaded = await uploadFile(
    file,
    "videos",
    onProgress
  );

  const video = {
    title: details.title || file.name,
    description: details.description || "",
    videoURL: uploaded.url,
    storagePath: uploaded.path,
    fileSize: uploaded.size,
    contentType: uploaded.contentType,
    creatorId: user.uid,
    views: 0,
    likes: 0,
    createdAt: Date.now(),
    status: "pending"
  };

  const videoId = await addRecord("videos", video);

  return {
    id: videoId,
    ...video
  };
}

// Retrieve latest published videos
export async function getVideos(amount = 6) {
  const videos = await getLatestRecords("videos", amount);

  return Object.entries(videos)
    .map(([id, video]) => ({ id, ...video }))
    .filter(video => video.status === "published")
    .reverse();
}

// Retrieve one video
export async function getVideo(videoId) {
  const video = await readData(`videos/${videoId}`);

  if (!video || video.status !== "published") {
    return null;
  }

  return { id: videoId, ...video };
}

// Record a view
export async function recordVideoView(videoId) {
  const video = await readData(`videos/${videoId}`);

  if (!video) {
    throw new Error("Video not found.");
  }

  return updateData(`videos/${videoId}`, {
    views: (video.views || 0) + 1
  });
}

// Like a video once per signed-in user
export async function likeVideo(videoId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to like videos.");
  }

  const likePath = `videoLikes/${videoId}/${user.uid}`;
  const existingLike = await readData(likePath);

  if (existingLike) {
    return false;
  }

  await addRecord(`videoLikes/${videoId}`, {
    userId: user.uid,
    createdAt: Date.now()
  });

  const video = await readData(`videos/${videoId}`);

  if (video) {
    await updateData(`videos/${videoId}`, {
      likes: (video.likes || 0) + 1
    });
  }

  return true;
}

// Remove a video record
export async function removeVideo(videoId) {
  const video = await readData(`videos/${videoId}`);

  if (!video) return;

  if (video.storagePath) {
    const { deleteUploadedFile } = await import("./storage.js");
    await deleteUploadedFile(video.storagePath);
  }

  return deleteData(`videos/${videoId}`);
}
