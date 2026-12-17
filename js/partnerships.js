
import {
  addRecord,
  readData,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";

// Submit a partnership application
export async function applyForPartnership(details) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  if (!details.company || !details.website || !details.email) {
    throw new Error("Company, website and email are required.");
  }

  return addRecord("partnershipApplications", {
    company: details.company,
    website: details.website,
    email: details.email,
    description: details.description || "",
    userId: user.uid,
    status: "pending",
    createdAt: Date.now()
  });
}

// Get approved partnerships
export async function getPartnerships() {
  const records = await getLatestRecords("partnerships", 100);

  return Object.entries(records)
    .map(([id, partnership]) => ({ id, ...partnership }))
    .filter(partnership => partnership.status === "approved")
    .reverse();
}

// Get one partnership
export async function getPartnership(partnershipId) {
  const partnership = await readData(
    `partnerships/${partnershipId}`
  );

  if (!partnership || partnership.status !== "approved") {
    return null;
  }

  return {
    id: partnershipId,
    ...partnership
  };
}
