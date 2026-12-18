
/* =====================================
   X GIRL — FIREBASE DATABASE SERVICE
===================================== */

import {
  ref,
  get,
  set,
  push,
  update,
  remove,
  onValue,
  query,
  orderByChild,
  limitToLast
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import { database } from "./firebase.js";

/* =====================================
   PATH VALIDATION
===================================== */

function validatePath(path) {
  if (
    typeof path !== "string" ||
    !path.trim() ||
    path.includes("//") ||
    /[.#$[\]]/.test(path)
  ) {
    throw new Error("Invalid Firebase database path.");
  }

  return path.trim();
}

function validateAmount(amount) {
  const value = Number(amount);

  if (!Number.isInteger(value) || value < 1 || value > 1000) {
    throw new Error("Record limit must be between 1 and 1000.");
  }

  return value;
}

/* =====================================
   SAVE DATA
===================================== */

export async function saveData(path, data) {
  const safePath = validatePath(path);

  if (data === undefined) {
    throw new Error("No data was provided.");
  }

  await set(ref(database, safePath), data);

  return true;
}

/* =====================================
   READ DATA
===================================== */

export async function readData(path) {
  const safePath = validatePath(path);

  const snapshot = await get(ref(database, safePath));

  return snapshot.exists() ? snapshot.val() : null;
}

/* =====================================
   ADD NEW RECORD
===================================== */

export async function addRecord(path, data) {
  const safePath = validatePath(path);

  if (
    data === null ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Record data must be an object.");
  }

  const newRecord = push(ref(database, safePath));

  await set(newRecord, {
    ...data,
    createdAt: data.createdAt || Date.now()
  });

  return newRecord.key;
}

/* =====================================
   UPDATE EXISTING DATA
===================================== */

export async function updateData(path, data) {
  const safePath = validatePath(path);

  if (
    data === null ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Update data must be an object.");
  }

  await update(ref(database, safePath), data);

  return true;
}

/* =====================================
   DELETE DATA
===================================== */

export async function deleteData(path) {
  const safePath = validatePath(path);

  await remove(ref(database, safePath));

  return true;
}

/* =====================================
   LISTEN FOR DATABASE CHANGES
===================================== */

export function listenToData(path, callback, errorCallback) {
  const safePath = validatePath(path);

  if (typeof callback !== "function") {
    throw new Error("A valid database callback is required.");
  }

  return onValue(
    ref(database, safePath),

    snapshot => {
      callback(
        snapshot.exists() ? snapshot.val() : null
      );
    },

    error => {
      console.error("Firebase database listener error:", error);

      if (typeof errorCallback === "function") {
        errorCallback(error);
      }
    }
  );
}

/* =====================================
   GET LATEST RECORDS
===================================== */

export async function getLatestRecords(path, amount = 6) {
  const safePath = validatePath(path);
  const safeAmount = validateAmount(amount);

  const recordsQuery = query(
    ref(database, safePath),
    orderByChild("createdAt"),
    limitToLast(safeAmount)
  );

  const snapshot = await get(recordsQuery);

  if (!snapshot.exists()) {
    return {};
  }

  return snapshot.val() || {};
}

/* =====================================
   GET A SINGLE RECORD
===================================== */

export async function getRecord(path, recordId) {
  const safePath = validatePath(path);

  if (
    typeof recordId !== "string" ||
    !recordId.trim() ||
    /[.#$[\]/]/.test(recordId)
  ) {
    throw new Error("Invalid record ID.");
  }

  const snapshot = await get(
    ref(database, safePath + "/" + recordId)
  );

  return snapshot.exists() ? snapshot.val() : null;
}
