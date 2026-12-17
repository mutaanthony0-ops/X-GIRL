
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getDatabase
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import {
  getAnalytics,
  isSupported
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyCiwlxRrVv89D7SCpatoSosHkO46VNHLHf8",
  authDomain: "x-girl-4beab.firebaseapp.com",
  databaseURL: "https://x-girl-4beab-default-rtdb.firebaseio.com",
  projectId: "x-girl-4beab",
  storageBucket: "x-girl-4beab.firebasestorage.app",
  messagingSenderId: "989353676754",
  appId: "1:989353676754:web:1cc7d5d3583169f470020b",
  measurementId: "G-BPZVN3DMTK"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);

export let analytics = null;

isSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch((error) => {
    console.warn("Firebase Analytics unavailable:", error);
  });
