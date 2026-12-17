
import {
  logEvent
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

import {
  addRecord
} from "./database.js";

import {
  analytics,
  auth
} from "./firebase.js";

// Track website activity
export function trackEvent(eventName, details = {}) {
  if (analytics) {
    logEvent(analytics, eventName, details);
  }
}

// Track a page visit
export function trackPageVisit(pageName = "X GIRL Homepage") {
  trackEvent("page_view", {
    page_title: pageName
  });
}

// Track video views
export async function trackVideoView(videoId) {
  trackEvent("video_view", {
    video_id: videoId
  });

  return addRecord(`analytics/videoViews/${videoId}`, {
    userId: auth.currentUser?.uid || "guest",
    createdAt: Date.now()
  });
}

// Track downloads
export async function trackDownload(videoId) {
  trackEvent("video_download", {
    video_id: videoId
  });

  return addRecord(`analytics/downloads/${videoId}`, {
    userId: auth.currentUser?.uid || "guest",
    createdAt: Date.now()
  });
}

// Track likes
export function trackLike(videoId) {
  trackEvent("video_like", {
    video_id: videoId
  });
}

// Track comments
export function trackComment(videoId) {
  trackEvent("video_comment", {
    video_id: videoId
  });
}
