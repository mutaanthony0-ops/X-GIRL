
import { auth } from "./firebase.js";

export const OWNER_UID = "TWmkvIO5OXSAYizNmKoFo6kNUyF3";

export function isOwner(user = auth.currentUser) {
  return Boolean(user && user.uid === OWNER_UID);
}

export function requireOwner() {
  const user = auth.currentUser;

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Access denied. Owner account required.");
  }

  return user;
}
