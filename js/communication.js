
import {
  addRecord,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";

// Submit a visitor comment or complaint
export async function sendMessage(details) {
  const user = auth.currentUser;

  if (!details.message || !details.message.trim()) {
    throw new Error("Please enter a message.");
  }

  return addRecord("communications/messages", {
    userId: user?.uid || "guest",
    name: details.name || "Visitor",
    email: details.email || "",
    subject: details.subject || "General message",
    message: details.message.trim(),
    type: details.type || "comment",
    status: "unread",
    createdAt: Date.now()
  });
}

// Submit a video comment
export async function commentOnVideo(videoId, message) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to comment.");
  }

  if (!message || !message.trim()) {
    throw new Error("Please enter a comment.");
  }

  return addRecord(`videoComments/${videoId}`, {
    userId: user.uid,
    message: message.trim(),
    createdAt: Date.now()
  });
}

// Retrieve recent video comments
export async function getVideoComments(videoId) {
  const records = await getLatestRecords(
    `videoComments/${videoId}`,
    100
  );

  return Object.entries(records)
    .map(([id, comment]) => ({ id, ...comment }))
    .reverse();
}

// Retrieve recent communication messages
export async function getMessages() {
  const records = await getLatestRecords(
    "communications/messages",
    100
  );

  return Object.entries(records)
    .map(([id, message]) => ({ id, ...message }))
    .reverse();
}
