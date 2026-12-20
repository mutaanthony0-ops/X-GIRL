
/* =====================================
   X GIRL — FIREBASE CONFIGURATION
   Persistent Authentication
===================================== */

import {
  initializeApp,
  getApps,
  getApp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getDatabase
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import {
  getStorage
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

import {
  getAnalytics,
  isSupported
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

/* =====================================
   FIREBASE PROJECT CONFIGURATION
===================================== */

const firebaseConfig = {
  apiKey: "AIzaSyCiwlxrVv89D7SCpatoSosHkO46VNHLHf8",
  authDomain: "x-girl-4beab.firebaseapp.com",
  databaseURL: "https://x-girl-4beab-default-rtdb.firebaseio.com",
  projectId: "x-girl-4beab",
  storageBucket: "x-girl-4beab.firebasestorage.app",
  messagingSenderId: "989353676754",
  appId: "1:989353676754:web:1cc7d5d3583169f470020b",
  measurementId: "G-BPZVN3DMTK"
};

/* =====================================
   INITIALIZE FIREBASE
===================================== */

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

/* =====================================
   FIREBASE SERVICES
===================================== */

const auth = getAuth(app);

const database = getDatabase(app);

const storage = getStorage(app);

/* =====================================
   AUTHENTICATION PERSISTENCE
===================================== */

const authPersistenceReady = setPersistence(
  auth,
  browserLocalPersistence
).catch(error => {
  console.error(
    "X GIRL authentication persistence error:",
    error
  );

  throw error;
});

/* =====================================
   GOOGLE ANALYTICS
===================================== */

let analytics = null;

const analyticsReady = isSupported()
  .then(supported => {
    if (!supported) {
      console.warn(
        "X GIRL Analytics is not supported in this browser."
      );

      return null;
    }

    analytics = getAnalytics(app);

    return analytics;
  })
  .catch(error => {
    console.warn(
      "X GIRL Analytics initialization failed:",
      error
    );

    analytics = null;

    return null;
  });

/* =====================================
   EXPORT FIREBASE SERVICES
===================================== */

export {
  app,
  auth,
  database,
  storage,
  analytics,
  analyticsReady,
  authPersistenceReady
};
