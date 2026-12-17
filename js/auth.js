
import { auth } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// REGISTER A NEW PREMIUM ACCOUNT
export async function registerUser(email, password) {
  if (!email || !password) {
    throw new Error("Enter your email and password.");
  }

  if (password.length < 6) {
    throw new Error("Password must contain at least 6 characters.");
  }

  const result = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  return result.user;
}

// LOGIN TO AN EXISTING ACCOUNT
export async function loginUser(email, password) {
  if (!email || !password) {
    throw new Error("Enter your email and password.");
  }

  const result = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  return result.user;
}

// LOG OUT
export async function logoutUser() {
  await signOut(auth);
  return true;
}

// MONITOR LOGIN STATUS
export function monitorUser(callback) {
  return onAuthStateChanged(auth, (user) => {
    callback(user || null);
  });
}

// RESET PASSWORD
export async function resetPassword(email) {
  if (!email) {
    throw new Error("Enter your email address.");
  }

  await sendPasswordResetEmail(auth, email.trim());

  return true;
}
