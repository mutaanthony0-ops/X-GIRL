
import {
  getIdTokenResult
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  readData,
  updateData
} from "./database.js";

import { auth } from "./firebase.js";

// Verify administrator access
async function requireAdmin() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Administrator login required.");
  }

  const token = await getIdTokenResult(user, true);

  if (token.claims.admin !== true) {
    throw new Error("You do not have administrator permission.");
  }

  return user;
}

// Approve or reject a video
export async function reviewVideo(videoId, approved) {
  await requireAdmin();

  return updateData(`videos/${videoId}`, {
    status: approved ? "published" : "rejected",
    reviewedAt: Date.now()
  });
}

// Approve or reject a partnership
export async function reviewPartnership(partnershipId, approved) {
  await requireAdmin();

  return updateData(`partnerships/${partnershipId}`, {
    status: approved ? "approved" : "rejected",
    reviewedAt: Date.now()
  });
}

// Approve or reject an advertising application
export async function reviewAdvertising(adId, approved) {
  await requireAdmin();

  return updateData(`advertisements/${adId}`, {
    status: approved ? "approved" : "rejected",
    reviewedAt: Date.now()
  });
}

// Activate a subscription after payment is verified
export async function activateSubscription(userId, planId, paymentReference) {
  await requireAdmin();

  if (!paymentReference) {
    throw new Error("A verified payment reference is required.");
  }

  const durations = {
    weekly: 7,
    monthly: 30,
    yearly: 365
  };

  const days = durations[planId];

  if (!days) {
    throw new Error("Invalid subscription plan.");
  }

  const expiresAt = Date.now() + days * 24 * 60 * 60 * 1000;

  return updateData(`subscriptions/${userId}`, {
    planId,
    status: "active",
    paymentReference,
    activatedAt: Date.now(),
    expiresAt
  });
}

// Reply to a visitor message
export async function replyToMessage(messageId, reply) {
  await requireAdmin();

  if (!reply || !reply.trim()) {
    throw new Error("Please enter a reply.");
  }

  return updateData(`communications/messages/${messageId}`, {
    reply: reply.trim(),
    status: "replied",
    repliedAt: Date.now()
  });
}

// Update an advertisement
export async function updateAdvertisement(adId, details) {
  await requireAdmin();

  return updateData(`advertisements/${adId}`, {
    ...details,
    updatedAt: Date.now()
  });
}

// Read an individual video for administration
export async function getAdminVideo(videoId) {
  await requireAdmin();

  return readData(`videos/${videoId}`);
}
