
/* =====================================
   X GIRL — FINANCE MANAGEMENT
===================================== */

import {
  addRecord,
  readData,
  getLatestRecords
} from "./database.js";

import { auth } from "./firebase.js";
import { waitForAuth } from "./auth.js";
import { OWNER_UID } from "./owner.js";

/* =====================================
   OWNER ACCESS
===================================== */

async function requireFinanceOwner() {
  const user = auth.currentUser || await waitForAuth();

  if (!user || user.uid !== OWNER_UID) {
    throw new Error("Access denied. Owner account required.");
  }

  return user;
}

/* =====================================
   VALIDATION
===================================== */

function validateDetails(details) {
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    throw new Error("Invalid transaction details.");
  }
}

function validateAmount(amount) {
  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Enter a valid amount greater than zero.");
  }

  return value;
}

function validateCurrency(currency = "USD") {
  const value = String(currency).trim().toUpperCase();

  if (!["USD", "UGX"].includes(value)) {
    throw new Error("Currency must be USD or UGX.");
  }

  return value;
}

function cleanText(value, field, maximum = 200) {
  const result = String(value ?? "").trim();

  if (!result || result.length > maximum) {
    throw new Error(
      field + " is required and must not exceed " + maximum + " characters."
    );
  }

  return result;
}

function optionalText(value, maximum = 200) {
  return String(value ?? "").trim().slice(0, maximum);
}

/* =====================================
   RECORD INCOME
===================================== */

export async function recordIncome(details = {}) {
  const user = await requireFinanceOwner();

  validateDetails(details);

  const source = cleanText(details.source, "Income source");
  const amount = validateAmount(details.amount);
  const currency = validateCurrency(details.currency);

  return addRecord("finance/income", {
    source,
    amount,
    currency,
    reference: optionalText(details.reference, 150),
    description: optionalText(details.description, 500),
    status: "pending",
    recordedBy: user.uid,
    createdAt: Date.now()
  });
}

/* =====================================
   RECORD BUSINESS EXPENSE
===================================== */

export async function recordExpense(details = {}) {
  const user = await requireFinanceOwner();

  validateDetails(details);

  const description = cleanText(
    details.description,
    "Expense description"
  );

  const amount = validateAmount(details.amount);
  const currency = validateCurrency(details.currency);

  return addRecord("finance/expenses", {
    description,
    amount,
    currency,
    category: optionalText(details.category, 100),
    reference: optionalText(details.reference, 150),
    status: "recorded",
    recordedBy: user.uid,
    createdAt: Date.now()
  });
}

/* =====================================
   RECORD AFFILIATE COMMISSION
===================================== */

export async function recordCommission(details = {}) {
  const user = await requireFinanceOwner();

  validateDetails(details);

  const platform = cleanText(details.platform, "Platform");
  const amount = validateAmount(details.amount);
  const currency = validateCurrency(details.currency);

  return addRecord("finance/commissions", {
    platform,
    amount,
    currency,
    reference: optionalText(details.reference, 150),
    description: optionalText(details.description, 500),
    status: "pending",
    recordedBy: user.uid,
    createdAt: Date.now()
  });
}

/* =====================================
   RECORD WITHDRAWAL
===================================== */

export async function recordWithdrawal(details = {}) {
  const user = await requireFinanceOwner();

  validateDetails(details);

  const amount = validateAmount(details.amount);
  const currency = validateCurrency(details.currency);
  const method = cleanText(details.method, "Withdrawal method");

  return addRecord("finance/withdrawals", {
    amount,
    currency,
    method,
    reference: optionalText(details.reference, 150),
    description: optionalText(details.description, 500),
    status: "pending",
    recordedBy: user.uid,
    createdAt: Date.now()
  });
}

/* =====================================
   GET RECENT FINANCE RECORDS
===================================== */

export async function getFinanceRecords() {
  await requireFinanceOwner();

  const [
    income,
    expenses,
    commissions,
    withdrawals
  ] = await Promise.all([
    getLatestRecords("finance/income", 100),
    getLatestRecords("finance/expenses", 100),
    getLatestRecords("finance/commissions", 100),
    getLatestRecords("finance/withdrawals", 100)
  ]);

  return {
    income,
    expenses,
    commissions,
    withdrawals
  };
}

/* =====================================
   GET INDIVIDUAL INCOME RECORD
===================================== */

export async function getIncomeRecord(recordId) {
  await requireFinanceOwner();

  if (
    typeof recordId !== "string" ||
    !recordId.trim() ||
    /[.#$[\]/]/.test(recordId)
  ) {
    throw new Error("Invalid income record ID.");
  }

  return readData("finance/income/" + recordId);
}

/* =====================================
   GET INDIVIDUAL EXPENSE RECORD
===================================== */

export async function getExpenseRecord(recordId) {
  await requireFinanceOwner();

  if (
    typeof recordId !== "string" ||
    !recordId.trim() ||
    /[.#$[\]/]/.test(recordId)
  ) {
    throw new Error("Invalid expense record ID.");
  }

  return readData("finance/expenses/" + recordId);
}
