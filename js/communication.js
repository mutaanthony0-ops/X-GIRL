
import {
  addRecord,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";
import { OWNER_UID } from "./owner.js";
import { waitForAuth } from "./auth.js";

// =====================================
// X GIRL COMMUNICATIONS AND COMMENTS
// =====================================

function validateId(id, label = "ID") {
  if (
    typeof id !== "string" ||
    !id.trim() ||
    /[.#$[\]/]/.test(id)
  ) {
    throw new Error(`Invalid ${label}.`);
  }

  return id.trim();
}

function cleanText(value, label, maxLength) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required.`);
  }

  const result = value.trim();

  if (result.length > maxLength) {
    throw new Error(`${label} is too long.`);
  }

  return result;
}

function optionalText(value, maxLength = 200) {
  if (typeof value !== "string") return "";

  return value.trim().slice(0, maxLength);
}

function normalizeRecords(records) {
  if (!records || typeof records !== "object") {
    return [];
  }

  return Object.entries(records)
    .filter(([, item]) => item && typeof item === "object")
    .map(([id, item]) => ({
      id,
      ...item
    }))
    .reverse();
}

async function requireAdmin() {
  const user = await waitForAuth();

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Owner access required.");
  }

  return user;
}

// =====================================
// VISITOR MESSAGES AND COMPLAINTS
// =====================================

export async function sendMessage(details = {}) {
  if (!details || typeof details !== "object") {
    throw new Error("Invalid message details.");
  }

  const message = cleanText(
    details.message,
    "Message",
    5000
  );

  const name = optionalText(details.name, 100) || "Visitor";
  const email = optionalText(details.email, 254);
  const subject =
    optionalText(details.subject, 150) || "General message";

  const allowedTypes = [
    "comment",
    "complaint",
    "question",
    "support",
    "other"
  ];

  const type = allowedTypes.includes(details.type)
    ? details.type
    : "comment";

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Please enter a valid email address.");
  }

  const user = auth.currentUser;

  return addRecord("communications/messages", {
    userId: user?.uid || null,
    name,
    email,
    subject,
    message,
    type,
    status: "unread",
    createdAt: Date.now()
  });
}

// =====================================
// SUBMIT VIDEO COMMENT
// =====================================

export async function commentOnVideo(videoId, message) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to comment.");
  }

  videoId = validateId(videoId, "Video ID");

  const cleanMessage = cleanText(
    message,
    "Comment",
    2000
  );

  return addRecord(`videoComments/${videoId}`, {
    videoId,
    userId: user.uid,
    displayName: user.displayName || "Member",
    message: cleanMessage,
    status: "pending",
    createdAt: Date.now()
  });
}

// =====================================
// GET APPROVED COMMENTS FOR A VIDEO
// =====================================

export async function getVideoComments(videoId) {
  videoId = validateId(videoId, "Video ID");

  const records = await getLatestRecords(
    `videoComments/${videoId}`,
    100
  );

  return normalizeRecords(records).filter(
    comment => comment.status === "approved"
  );
}

// =====================================
// OWNER: GET PENDING VIDEO COMMENTS
// =====================================

export async function getPendingVideoComments(videoId) {
  await requireAdmin();

  videoId = validateId(videoId, "Video ID");

  const records = await getLatestRecords(
    `videoComments/${videoId}`,
    100
  );

  return normalizeRecords(records).filter(
    comment => comment.status === "pending"
  );
}

// =====================================
// OWNER: APPROVE OR REJECT COMMENT
// =====================================

export async function moderateVideoComment(
  videoId,
  commentId,
  approved
) {
  const owner = await requireAdmin();

  videoId = validateId(videoId, "Video ID");
  commentId = validateId(commentId, "Comment ID");

  if (typeof approved !== "boolean") {
    throw new Error("Invalid moderation decision.");
  }

  const { updateData } = await import("./database.js");

  return updateData(
    `videoComments/${videoId}/${commentId}`,
    {
      status: approved ? "approved" : "rejected",
      reviewedAt: Date.now(),
      reviewedBy: owner.uid
    }
  );
}

// =====================================
// OWNER: GET VISITOR MESSAGES
// =====================================

export async function getMessages() {
  await requireAdmin();

  const records = await getLatestRecords(
    "communications/messages",
    100
  );

  return normalizeRecords(records);
}

// =====================================
// OWNER: MARK MESSAGE AS READ
// =====================================

export async function markMessageAsRead(messageId) {
  const owner = await requireAdmin();

  messageId = validateId(messageId, "Message ID");

  const { updateData } = await import("./database.js");

  return updateData(
    `communications/messages/${messageId}`,
    {
      status: "read",
      readAt: Date.now(),
      readBy: owner.uid
    }
  );
}
