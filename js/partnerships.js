
/* =====================================
   X GIRL — OWNER PARTNERSHIP MANAGEMENT
   Private affiliate and platform records
===================================== */

import {
  addRecord,
  readData,
  getLatestRecords,
  updateData,
  deleteData
} from "./database.js";

import { waitForAuth } from "./auth.js";
import { OWNER_UID } from "./owner.js";

const PARTNERSHIP_PATH = "partnerships";

async function requirePartnershipOwner() {
  const user = await waitForAuth();

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Access denied. Owner account required.");
  }

  return user;
}

function cleanText(value, field, required = false, maxLength = 1000) {
  const text = typeof value === "string" ? value.trim() : "";

  if (required && !text) {
    throw new Error(`${field} is required.`);
  }

  if (text.length > maxLength) {
    throw new Error(`${field} is too long.`);
  }

  return text;
}

function cleanURL(value, field, required = false) {
  const text = cleanText(value, field, required, 2000);

  if (!text) return "";

  try {
    const url = new URL(text);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error();
    }

    return url.href;
  } catch {
    throw new Error(`${field} must be a valid HTTP or HTTPS link.`);
  }
}

function normalizeRecords(records) {
  if (!records) return [];

  if (Array.isArray(records)) {
    return records
      .filter(Boolean)
      .map(record => ({ ...record }));
  }

  if (typeof records !== "object") return [];

  return Object.entries(records).map(([id, record]) => ({
    id,
    ...record
  }));
}

function preparePartnership(details = {}) {
  const platform = cleanText(
    details.platform || details.company,
    "Platform name",
    true,
    150
  );

  const website = cleanURL(
    details.website,
    "Website",
    true
  );

  const trackingLink = cleanURL(
    details.trackingLink,
    "Tracking link"
  );

  const termsURL = cleanURL(
    details.termsURL || details.termsUrl,
    "Terms URL"
  );

  const type = cleanText(
    details.type || details.partnershipType,
    "Partnership type",
    false,
    100
  );

  const commissionValue = Number(
    details.commissionRate ?? details.commission ?? 0
  );

  if (
    !Number.isFinite(commissionValue) ||
    commissionValue < 0 ||
    commissionValue > 100
  ) {
    throw new Error("Commission must be between 0 and 100.");
  }

  return {
    platform,
    company: platform,
    website,
    type,
    commissionRate: commissionValue,
    trackingLink,
    termsURL,
    description: cleanText(
      details.description,
      "Description",
      false,
      2000
    ),
    notes: cleanText(
      details.notes,
      "Private notes",
      false,
      5000
    ),
    status: cleanText(
      details.status || "active",
      "Status",
      true,
      30
    ),
    isPublic: false,
    updatedAt: Date.now()
  };
}

// Add an existing affiliate platform.
// Despite the legacy function name, this is NOT a public application.
export async function applyForPartnership(details = {}) {
  const user = await requirePartnershipOwner();
  const partnership = preparePartnership(details);

  return addRecord(PARTNERSHIP_PATH, {
    ...partnership,
    createdBy: user.uid,
    createdAt: Date.now()
  });
}

// Add a partnership using the clearer function name.
export async function addPartnership(details = {}) {
  return applyForPartnership(details);
}

// Retrieve all private partnership records for the owner.
export async function getPartnerships() {
  await requirePartnershipOwner();

  const records = await getLatestRecords(
    PARTNERSHIP_PATH,
    500
  );

  return normalizeRecords(records).reverse();
}

// Retrieve one private partnership record.
export async function getPartnership(partnershipId) {
  await requirePartnershipOwner();

  if (
    typeof partnershipId !== "string" ||
    !partnershipId.trim()
  ) {
    throw new Error("A valid partnership ID is required.");
  }

  const partnership = await readData(
    `${PARTNERSHIP_PATH}/${partnershipId}`
  );

  if (!partnership || typeof partnership !== "object") {
    return null;
  }

  return {
    id: partnershipId,
    ...partnership
  };
}

// Edit an existing partnership.
export async function updatePartnership(
  partnershipId,
  details = {}
) {
  const user = await requirePartnershipOwner();

  if (
    typeof partnershipId !== "string" ||
    !partnershipId.trim()
  ) {
    throw new Error("A valid partnership ID is required.");
  }

  const existing = await readData(
    `${PARTNERSHIP_PATH}/${partnershipId}`
  );

  if (!existing) {
    throw new Error("Partnership record was not found.");
  }

  const updated = preparePartnership({
    ...existing,
    ...details
  });

  await updateData(
    `${PARTNERSHIP_PATH}/${partnershipId}`,
    {
      ...updated,
      updatedBy: user.uid
    }
  );

  return {
    id: partnershipId,
    ...existing,
    ...updated
  };
}

// Delete a partnership record.
export async function deletePartnership(partnershipId) {
  await requirePartnershipOwner();

  if (
    typeof partnershipId !== "string" ||
    !partnershipId.trim()
  ) {
    throw new Error("A valid partnership ID is required.");
  }

  const existing = await readData(
    `${PARTNERSHIP_PATH}/${partnershipId}`
  );

  if (!existing) {
    throw new Error("Partnership record was not found.");
  }

  await deleteData(
    `${PARTNERSHIP_PATH}/${partnershipId}`
  );

  return true;
}
