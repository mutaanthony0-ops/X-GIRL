
import {
  addRecord,
  readData,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";

// Record an income transaction
export async function recordIncome(details) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  if (!details.source || !Number.isFinite(Number(details.amount)) ||
      Number(details.amount) <= 0) {
    throw new Error("Enter a valid income source and amount.");
  }

  return addRecord("finance/income", {
    source: details.source,
    amount: Number(details.amount),
    currency: details.currency || "USD",
    reference: details.reference || "",
    status: "pending",
    recordedBy: user.uid,
    createdAt: Date.now()
  });
}

// Record a business expense
export async function recordExpense(details) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  if (!details.description || !Number.isFinite(Number(details.amount)) ||
      Number(details.amount) <= 0) {
    throw new Error("Enter a valid description and amount.");
  }

  return addRecord("finance/expenses", {
    description: details.description,
    amount: Number(details.amount),
    currency: details.currency || "USD",
    recordedBy: user.uid,
    createdAt: Date.now()
  });
}

// Retrieve recent finance records
export async function getFinanceRecords() {
  const [income, expenses] = await Promise.all([
    getLatestRecords("finance/income", 100),
    getLatestRecords("finance/expenses", 100)
  ]);

  return {
    income,
    expenses
  };
}

// Retrieve one income record
export async function getIncomeRecord(recordId) {
  return readData(`finance/income/${recordId}`);
}
