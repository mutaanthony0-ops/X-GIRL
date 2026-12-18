
import { auth } from "./firebase.js";
import { OWNER_UID } from "./owner.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  readData,
  updateData
} from "./database.js";

// =====================================
// X GIRL ADMINISTRATION SERVICE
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

// Wait for Firebase and verify the actual owner.
function requireAdmin() {
  if (auth.currentUser) {
    if (auth.currentUser.uid !== OWNER_UID) {
      return Promise.reject(
        new Error("Access denied. Owner account required.")
      );
    }

    return Promise.resolve(auth.currentUser);
  }

  return new Promise((resolve, reject) => {
    let unsubscribe = null;

    const timeout = setTimeout(() => {
      if (unsubscribe) unsubscribe();

      reject(
        new Error("Authentication timed out. Please sign in again.")
      );
    }, 15000);

    unsubscribe = onAuthStateChanged(
      auth,
      user => {
        clearTimeout(timeout);
        unsubscribe();

        if (!user || user.uid !== OWNER_UID) {
          reject(
            new Error("Access denied. Owner account required.")
          );
          return;
        }

        resolve(user);
      },
      error => {
        clearTimeout(timeout);
        if (unsubscribe) unsubscribe();

        reject(
          new Error(error.message || "Authentication failed.")
        );
      }
    );
  });
}

// =====================================
// VIDEO APPROVAL
// =====================================

export async function reviewVideo(videoId, approved) {
  const owner = await requireAdmin();
  videoId = validateId(videoId, "video ID");

  if (typeof approved !== "boolean") {
    throw new Error("Invalid video approval decision.");
  }

  return updateData(`videos/${videoId}`, {
    status: approved ? "published" : "rejected",
    reviewedAt: Date.now(),
    reviewedBy: owner.uid
  });
}

// =====================================
// PARTNERSHIP APPROVAL
// =====================================

export async function reviewPartnership(partnershipId, approved) {
  const owner = await requireAdmin();
  partnershipId = validateId(partnershipId, "partnership ID");

  if (typeof approved !== "boolean") {
    throw new Error("Invalid partnership approval decision.");
  }

  return updateData(`partnerships/${partnershipId}`, {
    status: approved ? "approved" : "rejected",
    reviewedAt: Date.now(),
    reviewedBy: owner.uid
  });
}

// =====================================
// ADVERTISING APPROVAL
// =====================================

export async function reviewAdvertising(adId, approved) {
  const owner = await requireAdmin();
  adId = validateId(adId, "advertisement ID");

  if (typeof approved !== "boolean") {
    throw new Error("Invalid advertising approval decision.");
  }

  return updateData(`advertisements/${adId}`, {
    status: approved ? "approved" : "rejected",
    reviewedAt: Date.now(),
    reviewedBy: owner.uid
  });
}

// =====================================
// SUBSCRIPTION ACTIVATION
// =====================================

export async function activateSubscription(
  userId,
  planId,
  paymentReference
) {
  const owner = await requireAdmin();
  userId = validateId(userId, "user ID");

  const durations = {
    weekly: 7,
    monthly: 30,
    yearly: 365
  };

  const days = durations[planId];

  if (!days) {
    throw new Error("Invalid subscription plan.");
  }

  if (
    typeof paymentReference !== "string" ||
    !paymentReference.trim()
  ) {
    throw new Error("A payment reference is required.");
  }

  const now = Date.now();

  const expiresAt =
    now + days * 24 * 60 * 60 * 1000;

  return updateData(`subscriptions/${userId}`, {
    planId,
    status: "active",
    paymentReference: paymentReference.trim(),
    activatedAt: now,
    expiresAt,
    activatedBy: owner.uid
  });
}

// =====================================
// VISITOR COMMUNICATION
// =====================================

export async function replyToMessage(messageId, reply) {
  const owner = await requireAdmin();
  messageId = validateId(messageId, "message ID");

  if (
    typeof reply !== "string" ||
    !reply.trim()
  ) {
    throw new Error("Please enter a reply.");
  }

  return updateData(
    `communications/messages/${messageId}`,
    {
      reply: reply.trim(),
      status: "replied",
      repliedAt: Date.now(),
      repliedBy: owner.uid
    }
  );
}

// =====================================
// ADVERTISEMENT MANAGEMENT
// =====================================

export async function updateAdvertisement(adId, details) {
  const owner = await requireAdmin();
  adId = validateId(adId, "advertisement ID");

  if (
    !details ||
    typeof details !== "object" ||
    Array.isArray(details)
  ) {
    throw new Error("Invalid advertisement details.");
  }

  if (Object.keys(details).length === 0) {
    throw new Error("No advertisement changes provided.");
  }

  return updateData(`advertisements/${adId}`, {
    ...details,
    updatedAt: Date.now(),
    updatedBy: owner.uid
  });
}

// =====================================
// ADMIN VIDEO DETAILS
// =====================================

export async function getAdminVideo(videoId) {
  await requireAdmin();

  videoId = validateId(videoId, "video ID");

  return readData(`videos/${videoId}`);
}
