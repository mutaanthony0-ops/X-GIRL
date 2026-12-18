
import { isOwner, requireOwner } from "./owner.js";

import {
  readData,
  updateData
} from "./database.js";

// Verify owner access
function requireAdmin() {
  return requireOwner();
}

// Approve or reject a video
export async function reviewVideo(videoId, approved) {
  requireAdmin();

  return updateData(`videos/${videoId}`, {
    status: approved ? "published" : "rejected",
    reviewedAt: Date.now()
  });
}

// Approve or reject a partnership
export async function reviewPartnership(partnershipId, approved) {
  requireAdmin();

  return updateData(`partnerships/${partnershipId}`, {
    status: approved ? "approved" : "rejected",
    reviewedAt: Date.now()
  });
}

// Approve or reject an advertising application
export async function reviewAdvertising(adId, approved) {
  requireAdmin();

  return updateData(`advertisements/${adId}`, {
    status: approved ? "approved" : "rejected",
    reviewedAt: Date.now()
  });
}

// Activate a subscription after payment is verified
export async function activateSubscription(userId, planId, paymentReference) {
  requireAdmin();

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
  requireAdmin();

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
  requireAdmin();

  return updateData(`advertisements/${adId}`, {
    ...details,
    updatedAt: Date.now()
  });
}

// Read an individual video for administration
export async function getAdminVideo(videoId) {
  requireAdmin();

  return readData(`videos/${videoId}`);
}
