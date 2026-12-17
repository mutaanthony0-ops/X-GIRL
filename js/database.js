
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

// Save data
export function saveData(path, data) {
  return set(ref(database, path), data);
}

// Read data
export async function readData(path) {
  const snapshot = await get(ref(database, path));
  return snapshot.exists() ? snapshot.val() : null;
}

// Add a new record
export function addRecord(path, data) {
  const newRecord = push(ref(database, path));
  return set(newRecord, data).then(() => newRecord.key);
}

// Update existing data
export function updateData(path, data) {
  return update(ref(database, path), data);
}

// Delete data
export function deleteData(path) {
  return remove(ref(database, path));
}

// Listen for changes
export function listenToData(path, callback) {
  return onValue(ref(database, path), (snapshot) => {
    callback(snapshot.exists() ? snapshot.val() : null);
  });
}

// Get the latest records
export async function getLatestRecords(path, amount = 6) {
  const recordsQuery = query(
    ref(database, path),
    orderByChild("createdAt"),
    limitToLast(amount)
  );

  const snapshot = await get(recordsQuery);

  return snapshot.exists() ? snapshot.val() : {};
}
