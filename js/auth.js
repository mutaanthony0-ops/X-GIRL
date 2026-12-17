// X GIRL — FIREBASE AUTHENTICATION

import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

export function getCurrentUser() {
  return auth.currentUser;
}

export function monitorUser(callback) {
  return onAuthStateChanged(auth, callback);
}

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

export async function logoutUser() {
  return await signOut(auth);
}

export { auth };
