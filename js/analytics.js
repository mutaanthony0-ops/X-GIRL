
import {
  logEvent
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";

import { addRecord } from "./database.js";

import {
  analyticsReady,
  auth
} from "./firebase.js";

// =====================================
// X GIRL VIDEO ANALYTICS
// =====================================

async function getAnalyticsInstance() {
  try {
    return await analyticsReady;
  } catch (error) {
    console.warn("Analytics initialization failed:", error);
    return null;
  }
}

function validateVideoId(videoId) {
  if (
    typeof videoId !== "string" ||
    !videoId.trim() ||
    /[.#$[\]/]/.test(videoId)
  ) {
    throw new Error("Invalid video ID.");
  }

  return videoId.trim();
}

// Anonymous visitor identification.
// This is a pseudonymous browser ID, not a real identity.
function getVisitorId() {
  const key = "xgirl_analytics_visitor";

  try {
    let id = localStorage.getItem(key);

    if (!id) {
      id =
        "visitor_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 12);

      localStorage.setItem(key, id);
    }

    return id;
  } catch (error) {
    return null;
  }
}

function getViewerData() {
  const user = auth.currentUser;

  return {
    userId: user ? user.uid : null,
    visitorId: user ? null : getVisitorId(),
    createdAt: Date.now()
  };
}

// =====================================
// GOOGLE ANALYTICS EVENTS
// =====================================

export async function trackEvent(eventName, details = {}) {
  if (
    typeof eventName !== "string" ||
    !/^[a-zA-Z0-9_]{1,40}$/.test(eventName)
  ) {
    return;
  }

  const instance = await getAnalyticsInstance();

  if (!instance) return;

  try {
    logEvent(instance, eventName, details);
  } catch (error) {
    console.warn("Analytics event failed:", error);
  }
}

// =====================================
// PAGE VISITS
// =====================================

export async function trackPageVisit(
  pageName = "X GIRL Homepage"
) {
  await trackEvent("page_view", {
    page_title: pageName
  });
}

// =====================================
// VIDEO VIEWS
// =====================================

export async function trackVideoView(videoId) {
  videoId = validateVideoId(videoId);

  const viewer = getViewerData();

  await trackEvent("video_view", {
    video_id: videoId
  });

  return addRecord(
    `analytics/videoViews/${videoId}`,
    viewer
  );
}

// =====================================
// VIDEO WATCH TIME
// =====================================

export async function trackWatchDuration(
  videoId,
  durationSeconds
) {
  videoId = validateVideoId(videoId);

  const duration = Number(durationSeconds);

  if (
    !Number.isFinite(duration) ||
    duration <= 0 ||
    duration > 86400
  ) {
    throw new Error("Invalid watch duration.");
  }

  const viewer = getViewerData();

  await trackEvent("video_watch_duration", {
    video_id: videoId,
    watch_seconds: Math.round(duration)
  });

  return addRecord(
    `analytics/videoWatchTime/${videoId}`,
    {
      ...viewer,
      durationSeconds: Math.round(duration)
    }
  );
}

// =====================================
// VIDEO COMPLETION
// =====================================

export async function trackVideoCompletion(
  videoId,
  watchedPercentage = 100
) {
  videoId = validateVideoId(videoId);

  const percentage = Number(watchedPercentage);

  if (
    !Number.isFinite(percentage) ||
    percentage < 0 ||
    percentage > 100
  ) {
    throw new Error("Invalid completion percentage.");
  }

  const viewer = getViewerData();

  await trackEvent("video_complete", {
    video_id: videoId,
    completion_percentage: Math.round(percentage)
  });

  return addRecord(
    `analytics/videoCompletions/${videoId}`,
    {
      ...viewer,
      completionPercentage: Math.round(percentage)
    }
  );
}

// =====================================
// VIDEO DOWNLOADS
// =====================================

export async function trackDownload(videoId) {
  videoId = validateVideoId(videoId);

  const viewer = getViewerData();

  await trackEvent("video_download", {
    video_id: videoId
  });

  return addRecord(
    `analytics/downloads/${videoId}`,
    viewer
  );
}

// =====================================
// VIDEO LIKES
// =====================================

export function trackLike(videoId) {
  try {
    videoId = validateVideoId(videoId);

    trackEvent("video_like", {
      video_id: videoId
    }).catch(console.warn);
  } catch (error) {
    console.warn("Video like tracking failed:", error);
  }
}

// =====================================
// VIDEO COMMENTS
// =====================================

export function trackComment(videoId) {
  try {
    videoId = validateVideoId(videoId);

    trackEvent("video_comment", {
      video_id: videoId
    }).catch(console.warn);
  } catch (error) {
    console.warn("Video comment tracking failed:", error);
  }
}
