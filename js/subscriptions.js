
import { auth, database } from "./firebase.js";

import {
  ref,
  push,
  set,
  get
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

export const SUBSCRIPTION_PLANS = {
  weekly: {
    id: "weekly",
    name: "Weekly Premium",
    durationDays: 7,
    amountUGX: 5000
  },

  monthly: {
    id: "monthly",
    name: "Monthly Premium",
    durationDays: 30,
    amountUGX: 15000
  },

  yearly: {
    id: "yearly",
    name: "Yearly Premium",
    durationDays: 365,
    amountUGX: 120000
  }
};

// SUBMIT A PREMIUM SUBSCRIPTION REQUEST
export async function requestSubscription(planId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to request Premium.");
  }

  const plan = SUBSCRIPTION_PLANS[planId];

  if (!plan) {
    throw new Error("Invalid subscription plan.");
  }

  const requestRef = push(
    ref(database, "subscriptionRequests")
  );

  const request = {
    requestId: requestRef.key,
    userId: user.uid,
    email: user.email || "",
    planId: plan.id,
    planName: plan.name,
    durationDays: plan.durationDays,
    amountUGX: plan.amountUGX,
    status: "pending",
    paymentStatus: "unpaid",
    createdAt: Date.now()
  };

  await set(requestRef, request);

  return request;
}

// GET THE CUSTOMER'S ACTIVE SUBSCRIPTION
export async function getMySubscription() {
  const user = auth.currentUser;

  if (!user) {
    return null;
  }

  const subscriptionRef = ref(
    database,
    `subscriptions/${user.uid}`
  );

  const snapshot = await get(subscriptionRef);

  if (!snapshot.exists()) {
    return null;
  }

  const subscription = snapshot.val();

  if (subscription.status !== "active") {
    return null;
  }

  if (
    subscription.expiresAt &&
    subscription.expiresAt <= Date.now()
  ) {
    return null;
  }

  return subscription;
}

// CHECK PREMIUM ACCESS
export async function hasPremiumAccess() {
  const subscription = await getMySubscription();

  return Boolean(subscription);
}

// GET ALL AVAILABLE PLANS
export function getSubscriptionPlans() {
  return Object.values(SUBSCRIPTION_PLANS);
}
