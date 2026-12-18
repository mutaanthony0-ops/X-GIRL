
import {
  addRecord,
  readData,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";

// =====================================
// X GIRL ADVERTISING SERVICE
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

function getVisitorId() {
  const key = "xgirl_visitor_id";

  try {
    let visitorId = localStorage.getItem(key);

    if (!visitorId) {
      visitorId =
        "visitor_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 12);

      localStorage.setItem(key, visitorId);
    }

    return visitorId;
  } catch (error) {
    return null;
  }
}

// =====================================
// SUBMIT ADVERTISING APPLICATION
// =====================================

export async function applyForAdvertising(details) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  if (
    !details ||
    typeof details !== "object" ||
    Array.isArray(details)
  ) {
    throw new Error("Invalid advertising application.");
  }

  const company =
    typeof details.company === "string"
      ? details.company.trim()
      : "";

  const email =
    typeof details.email === "string"
      ? details.email.trim()
      : "";

  if (!company || !email) {
    throw new Error("Company and email are required.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  return addRecord("advertisingApplications", {
    company,
    email,
    website: String(details.website || "").trim(),
    campaign: String(details.campaign || "").trim(),
    userId: user.uid,
    status: "pending",
    createdAt: Date.now()
  });
}

// =====================================
// GET APPROVED ADVERTISEMENTS
// =====================================

export async function getAdvertisements() {
  const records =
    await getLatestRecords("advertisements", 100);

  if (!records || typeof records !== "object") {
    return [];
  }

  return Object.entries(records)
    .filter(([id, ad]) =>
      id &&
      ad &&
      typeof ad === "object" &&
      ad.status === "approved"
    )
    .map(([id, ad]) => ({
      id,
      ...ad
    }))
    .reverse();
}

// =====================================
// GET ONE APPROVED ADVERTISEMENT
// =====================================

export async function getAdvertisement(adId) {
  adId = validateId(adId, "advertisement ID");

  const ad = await readData(
    `advertisements/${adId}`
  );

  if (
    !ad ||
    typeof ad !== "object" ||
    ad.status !== "approved"
  ) {
    return null;
  }

  return {
    id: adId,
    ...ad
  };
}

// =====================================
// RECORD ADVERTISEMENT VIEW
// =====================================

export async function recordAdView(adId) {
  adId = validateId(adId, "advertisement ID");

  const ad = await readData(
    `advertisements/${adId}`
  );

  if (
    !ad ||
    typeof ad !== "object" ||
    ad.status !== "approved"
  ) {
    throw new Error("Advertisement unavailable.");
  }

  const user = auth.currentUser;
  const visitorId = getVisitorId();

  return addRecord(
    `advertisementViews/${adId}`,
    {
      advertisementId: adId,
      visitorId,
      userId: user ? user.uid : null,
      createdAt: Date.now()
    }
  );
}
