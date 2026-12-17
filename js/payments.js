
import { auth } from "./firebase.js";
import { SUBSCRIPTION_PLANS } from "./subscriptions.js";

// Payment provider checkout URL will be configured
// after the provider approves X GIRL.
const PAYMENT_CONFIG = {
  currency: "USD",
  methods: ["visa", "mastercard"],
  checkoutUrl: ""
};

export async function startCardPayment(planId) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in before making a payment.");
  }

  const plan = SUBSCRIPTION_PLANS[planId];

  if (!plan) {
    throw new Error("Invalid subscription plan.");
  }

  if (!PAYMENT_CONFIG.checkoutUrl) {
    throw new Error(
      "Card checkout is not connected yet. Payment provider approval is required."
    );
  }

  throw new Error(
    "Payment checkout must be connected through the provider's secure server integration."
  );
}

export function getPaymentOptions() {
  return {
    currency: PAYMENT_CONFIG.currency,
    methods: [...PAYMENT_CONFIG.methods]
  };
}
