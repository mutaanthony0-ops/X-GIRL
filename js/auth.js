
// X GIRL — FIREBASE AUTHENTICATION

import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// Current logged-in user
export function getCurrentUser() {
  return auth.currentUser;
}

// Monitor login state
export function monitorUser(callback) {
  return onAuthStateChanged(auth, callback);
}

// Login
export async function loginUser(email, password) {
  if (!email || !password) {
    throw new Error("Enter your email and password.");
  }

  return await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
}

// Register
export async function registerUser(email, password) {
  if (!email || !password) {
    throw new Error("Enter your email and password.");
  }

  return await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
}

// Logout
export async function logoutUser() {
  return await signOut(auth);
}

// Re-export Firebase authentication
export { auth };
