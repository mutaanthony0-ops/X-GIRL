
/* =====================================
   X GIRL — FIREBASE AUTHENTICATION
   Persistent Owner Session
===================================== */

import {
  auth,
  authPersistenceReady
} from "./firebase.js";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

/* =====================================
   CURRENT USER
===================================== */

export function getCurrentUser() {
  return auth.currentUser;
}

/* =====================================
   MONITOR AUTHENTICATION
===================================== */

export function monitorUser(callback, errorCallback) {
  if (typeof callback !== "function") {
    throw new Error(
      "A valid authentication callback is required."
    );
  }

  return onAuthStateChanged(
    auth,
    callback,
    errorCallback
  );
}

/* =====================================
   WAIT FOR AUTHENTICATION RESTORATION
===================================== */

export async function waitForAuth() {
  await authPersistenceReady;

  if (auth.currentUser) {
    return auth.currentUser;
  }

  return new Promise((resolve, reject) => {
    let unsubscribe = null;
    let settled = false;

    const timeout = setTimeout(() => {
      if (settled) return;

      settled = true;

      if (unsubscribe) unsubscribe();

      reject(
        new Error(
          "Authentication restoration timed out. Please refresh and try again."
        )
      );
    }, 20000);

    unsubscribe = onAuthStateChanged(
      auth,
      user => {
        if (settled) return;

        settled = true;
        clearTimeout(timeout);

        if (unsubscribe) unsubscribe();

        resolve(user);
      },
      error => {
        if (settled) return;

        settled = true;
        clearTimeout(timeout);

        if (unsubscribe) unsubscribe();

        reject(error);
      }
    );
  });
}

/* =====================================
   VALIDATE LOGIN DETAILS
===================================== */

function validateCredentials(email, password) {
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new Error(
      "Enter your email and password."
    );
  }

  const cleanEmail = email.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error(
      "Enter a valid email address."
    );
  }

  if (password.length < 6) {
    throw new Error(
      "Password must contain at least 6 characters."
    );
  }

  return cleanEmail;
}

/* =====================================
   LOGIN
===================================== */

export async function loginUser(email, password) {
  const cleanEmail = validateCredentials(
    email,
    password
  );

  try {
    await authPersistenceReady;

    return await signInWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );
  } catch (error) {
    console.error(
      "X GIRL login error:",
      error
    );

    throw error;
  }
}

/* =====================================
   REGISTER
===================================== */

export async function registerUser(email, password) {
  const cleanEmail = validateCredentials(
    email,
    password
  );

  try {
    await authPersistenceReady;

    return await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      password
    );
  } catch (error) {
    console.error(
      "X GIRL registration error:",
      error
    );

    throw error;
  }
}

/* =====================================
   LOGOUT
===================================== */

export async function logoutUser() {
  try {
    await authPersistenceReady;
    await signOut(auth);

    return true;
  } catch (error) {
    console.error(
      "X GIRL logout error:",
      error
    );

    throw error;
  }
}

/* =====================================
   EXPORT FIREBASE AUTH
===================================== */

export { auth };
