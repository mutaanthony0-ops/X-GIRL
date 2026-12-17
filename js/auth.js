
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { auth } from "./firebase.js";

// Register a new user
export function registerUser(email, password) {
  return createUserWithEmailAndPassword(
    auth,
    email,
    password
  );
}

// Login an existing user
export function loginUser(email, password) {
  return signInWithEmailAndPassword(
    auth,
    email,
    password
  );
}

// Logout
export function logoutUser() {
  return signOut(auth);
}

// Monitor login status
export function monitorUser(callback) {
  return onAuthStateChanged(auth, callback);
}

// Reset forgotten password
export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}
