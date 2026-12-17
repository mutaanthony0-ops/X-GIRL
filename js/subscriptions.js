
import {
  addRecord,
  readData
} from "./database.js";

import { auth } from "./firebase.js";

// Available subscription plans
export const subscriptionPlans = {
  weekly: {
    name: "Weekly",
    durationDays: 7
  },
  monthly: {
    name: "Monthly",
    durationDays: 30
  },
  yearly: {
    name: "Yearly",
    durationDays: 365
  }
};

// Create a subscription request
export async function requestSubscription(planId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  const plan = subscriptionPlans[planId];

  if (!plan) {
    throw new Error("Invalid subscription plan.");
  }

  const requestId = await addRecord("subscriptionRequests", {
    userId: user.uid,
    planId,
    planName: plan.name,
    status: "pending",
    createdAt: Date.now()
  });

  return requestId;
}

// Check a user's subscription
export async function getMySubscription() {
  const user = auth.currentUser;

  if (!user) return null;

  const subscription = await readData(
    `subscriptions/${user.uid}`
  );

  if (!subscription || subscription.status !== "active") {
    return null;
  }

  if (subscription.expiresAt <= Date.now()) {
    return null;
  }

  return subscription;
}

// Check whether a user has premium access
export async function hasPremiumAccess() {
  const subscription = await getMySubscription();

  return Boolean(subscription);
}
