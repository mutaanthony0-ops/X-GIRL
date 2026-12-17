
import {
  addRecord,
  readData,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";

// Submit an advertising application
export async function applyForAdvertising(details) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  if (!details.company || !details.email) {
    throw new Error("Company and email are required.");
  }

  return addRecord("advertisingApplications", {
    company: details.company,
    email: details.email,
    website: details.website || "",
    campaign: details.campaign || "",
    userId: user.uid,
    status: "pending",
    createdAt: Date.now()
  });
}

// Get approved advertisements
export async function getAdvertisements() {
  const records = await getLatestRecords("advertisements", 100);

  return Object.entries(records)
    .map(([id, ad]) => ({ id, ...ad }))
    .filter(ad => ad.status === "approved")
    .reverse();
}

// Get one advertisement
export async function getAdvertisement(adId) {
  const ad = await readData(`advertisements/${adId}`);

  if (!ad || ad.status !== "approved") {
    return null;
  }

  return {
    id: adId,
    ...ad
  };
}

// Record an advertisement view
export async function recordAdView(adId) {
  const ad = await readData(`advertisements/${adId}`);

  if (!ad || ad.status !== "approved") {
    throw new Error("Advertisement unavailable.");
  }

  return addRecord(`advertisementViews/${adId}`, {
    createdAt: Date.now()
  });
}
