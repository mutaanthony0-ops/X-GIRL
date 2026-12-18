
import {
  logEvent
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

import { addRecord } from "./database.js";

import {
  analyticsReady,
  auth
} from "./firebase.js";

async function getAnalyticsInstance() {
  try {
    return await analyticsReady;
  } catch (error) {
    console.warn("Analytics initialization failed:", error);
    return null;
  }
}

export async function trackEvent(eventName, details = {}) {
  const instance = await getAnalyticsInstance();

  if (!instance) return;

  try {
    logEvent(instance, eventName, details);
  } catch (error) {
    console.warn("Analytics event failed:", error);
  }
}

export async function trackPageVisit(pageName = "X GIRL Homepage") {
  await trackEvent("page_view", {
    page_title: pageName
  });
}

export async function trackVideoView(videoId) {
  await trackEvent("video_view", {
    video_id: videoId
  });

  return addRecord(`analytics/videoViews/${videoId}`, {
    userId: auth.currentUser?.uid || "guest",
    createdAt: Date.now()
  });
}

export async function trackDownload(videoId) {
  await trackEvent("video_download", {
    video_id: videoId
  });

  return addRecord(`analytics/downloads/${videoId}`, {
    userId: auth.currentUser?.uid || "guest",
    createdAt: Date.now()
  });
}

export function trackLike(videoId) {
  trackEvent("video_like", {
    video_id: videoId
  }).catch(console.warn);
}

export function trackComment(videoId) {
  trackEvent("video_comment", {
    video_id: videoId
  }).catch(console.warn);
}
