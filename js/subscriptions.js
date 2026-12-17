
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
    amountUSD: 1.15
  },
  monthly: {
    id: "monthly",
    name: "Monthly Premium",
    durationDays: 30,
    amountUSD: 3.45
  },
  yearly: {
    id: "yearly",
    name: "Yearly Premium",
    durationDays: 365,
    amountUSD: 27.60
  }
};

export async function requestSubscription(planId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in to continue.");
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
    amount: plan.amountUSD,
    currency: "USD",
    paymentMethod: "card",
    paymentStatus: "unpaid",
    status: "pending",
    createdAt: Date.now()
  };

  await set(requestRef, request);

  return request;
}

export async function getMySubscription() {
  const user = auth.currentUser;

  if (!user) return null;

  const snapshot = await get(
    ref(database, `subscriptions/${user.uid}`)
  );

  if (!snapshot.exists()) return null;

  const subscription = snapshot.val();

  if (subscription.status !== "active") return null;

  if (
    subscription.expiresAt &&
    subscription.expiresAt <= Date.now()
  ) {
    return null;
  }

  return subscription;
}

export async function hasPremiumAccess() {
  return Boolean(await getMySubscription());
}

export function getSubscriptionPlans() {
  return Object.values(SUBSCRIPTION_PLANS);
}
