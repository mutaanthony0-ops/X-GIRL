
/* =====================================
   X GIRL — OWNER AUTHORIZATION
===================================== */

import { auth } from "./firebase.js";
import { waitForAuth } from "./auth.js";

/* =====================================
   AUTHORIZED OWNER
===================================== */

export const OWNER_UID = "TWmkvIO5OXSAYizNmKoFo6kNUyF3";

/* =====================================
   CHECK OWNER
===================================== */

export function isOwner(user = auth.currentUser) {
  return Boolean(
    user &&
    typeof user.uid === "string" &&
    user.uid === OWNER_UID
  );
}

/* =====================================
   REQUIRE OWNER
===================================== */

export async function requireOwner() {
  const user = auth.currentUser || await waitForAuth();

  if (!isOwner(user)) {
    throw new Error(
      "Access denied. X GIRL owner account required."
    );
  }

  return user;
}

/* =====================================
   VERIFY OWNER UID
===================================== */

export function verifyOwnerUID(uid) {
  return typeof uid === "string" && uid === OWNER_UID;
}
