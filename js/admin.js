JavaScript

import { database } from "./firebase.js";
import { loginUser, logoutUser, monitorUser } from "./auth.js";
import { isOwner } from "./owner.js";

import {
  ref,
  get,
  set,
  remove
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

// =====================================
// ELEMENTS
// =====================================

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const message = document.getElementById("message");
const adminContent = document.getElementById("adminContent");
const loginForm = document.getElementById("ownerLoginForm");
const emailInput = document.getElementById("ownerEmail");
const passwordInput = document.getElementById("ownerPassword");
const loginButton = document.getElementById("loginButton");

if (
  !loginPanel ||
  !dashboard ||
  !message ||
  !adminContent ||
  !loginForm ||
  !emailInput ||
  !passwordInput ||
  !loginButton
) {
  throw new Error("Admin page elements are missing. Check admin.html.");
}

let loginInProgress = false;
let authReady = false;

// =====================================
// SCREEN MANAGEMENT
// =====================================

function showLogin() {
  loginPanel.style.display = "block";
  dashboard.style.display = "none";
}

function showDashboard() {
  loginPanel.style.display = "none";
  dashboard.style.display = "block";
}

function showSection(title, description) {
  adminContent.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = title;

  const paragraph = document.createElement("p");
  paragraph.textContent = description;

  adminContent.append(heading, paragraph);
}

function checkOwner() {
  if (!isOwner()) {
    throw new Error("Owner access required.");
  }
}

function showError(error) {
  console.error(error);
  alert(error?.message || "Something went wrong.");
}

// =====================================
// FORM HELPERS
// =====================================

function makeField(label, name, type = "text", required = false) {
  const wrapper = document.createElement("div");
  const caption = document.createElement("label");
  const input = document.createElement("input");

  caption.textContent = label;
  input.name = name;
  input.type = type;
  input.required = required;
  input.placeholder = label;

  input.style.cssText =
    "width:100%;padding:12px;margin:7px 0 14px;background:#090909;color:white;border:1px solid #555;border-radius:6px;";

  wrapper.append(caption, input);
  return wrapper;
}

function makeButton(label, callback) {
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", callback);

  return button;
}

function makeSelect(label, name, options) {
  const wrapper = document.createElement("div");
  const caption = document.createElement("label");
  const select = document.createElement("select");

  caption.textContent = label;
  select.name = name;

  options.forEach(([value, text]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    select.append(option);
  });

  select.style.cssText =
    "width:100%;padding:12px;margin:7px 0 14px;background:#090909;color:white;border:1px solid #555;border-radius:6px;";

  wrapper.append(caption, select);
  return wrapper;
}

// =====================================
// VIDEO MANAGEMENT
// =====================================

async function showVideos() {
  try {
    checkOwner();

    showSection(
      "Video Management",
      "Add, review and publish videos."
    );

    // Load video functions only when this section is opened.
    const {
      getAllVideos,
      addVideo,
      publishVideo,
      deleteVideo
    } = await import("./videos.js");

    const form = document.createElement("form");

    form.append(
      makeField("Video title", "title", "text", true),
      makeField("DoodStream video link", "videoURL", "url", true),
      makeField("Cover image URL", "thumbnailURL", "url", true),
      makeField("Category", "category"),
      makeField("Description", "description"),
      makeField("Creator name", "creatorName"),
      makeField("Creator email (private)", "creatorEmail", "email")
    );

    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = "SAVE VIDEO";

    form.append(save);
    adminContent.append(form);

    form.addEventListener("submit", async event => {
      event.preventDefault();

      try {
        checkOwner();

        save.disabled = true;
        save.textContent = "SAVING...";

        await addVideo(
          Object.fromEntries(new FormData(form).entries())
        );

        alert("Video saved privately.");
        await showVideos();

      } catch (error) {
        showError(error);
        save.disabled = false;
        save.textContent = "SAVE VIDEO";
      }
    });

    const heading = document.createElement("h3");
    heading.textContent = "Saved Videos";
    adminContent.append(heading);

    const videos = await getAllVideos();

    if (!videos || !videos.length) {
      adminContent.append(
        document.createTextNode("No videos added yet.")
      );
      return;
    }

    videos.forEach(video => {
      const item = document.createElement("div");

      item.style.cssText =
        "background:#222;padding:15px;margin:12px 0;border-radius:8px;";

      const title = document.createElement("h3");
      title.textContent = video.title || "Untitled";

      const status = document.createElement("p");
      status.textContent = "Status: " + (video.status || "pending");

      const creator = document.createElement("p");
      creator.textContent =
        "Creator: " + (video.creatorName || "Not specified");

      const email = document.createElement("p");
      email.textContent =
        "Private email: " + (video.creatorEmail || "Not supplied");

      item.append(title, status, creator, email);

      if (video.thumbnailURL) {
        const image = document.createElement("img");
        image.src = video.thumbnailURL;
        image.alt = "Video cover";
        image.style.maxWidth = "180px";
        item.append(image);
      }

      if (video.status !== "published") {
        item.append(
          makeButton("PUBLISH VIDEO", async () => {
            try {
              checkOwner();
              await publishVideo(video.id);
              alert("Video published.");
              await showVideos();
            } catch (error) {
              showError(error);
            }
          })
        );
      }

      item.append(
        makeButton("DELETE VIDEO", async () => {
          if (!confirm("Delete this video permanently?")) return;

          try {
            checkOwner();
            await deleteVideo(video.id);
            await showVideos();
          } catch (error) {
            showError(error);
          }
        })
      );

      adminContent.append(item);
    });

  } catch (error) {
    console.error("Video management error:", error);
    adminContent.textContent =
      "Video management error: " + error.message;
  }
}

// =====================================
// PARTNERSHIPS
// =====================================

async function showPartnerships() {
  try {
    checkOwner();

    showSection(
      "Partnership Management",
      "Record partner platforms and their commercial agreements."
    );

    const form = document.createElement("form");

    form.append(
      makeField("Partner platform name", "name", "text", true),
      makeField("Partner website", "website", "url", true),
      makeField("Partnership type", "type", "text", true),
      makeField("Commission rate (%)", "commission", "number"),
      makeField("Tracking or referral link", "trackingLink", "url"),
      makeField("Agreement or terms URL", "termsURL", "url"),
      makeField("Notes", "notes")
    );

    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = "SAVE PARTNER";

    form.append(save);
    adminContent.append(form);

    form.addEventListener("submit", async event => {
      event.preventDefault();

      try {
        checkOwner();
        save.disabled = true;

        const data = Object.fromEntries(
          new FormData(form).entries()
        );

        const id = crypto.randomUUID();

        await set(ref(database, "partners/" + id), {
          name: data.name,
          website: data.website,
          type: data.type,
          commission: Number(data.commission) || 0,
          trackingLink: data.trackingLink || "",
          termsURL: data.termsURL || "",
          notes: data.notes || "",
          createdAt: Date.now()
        });

        alert("Partner saved.");
        await showPartnerships();

      } catch (error) {
        showError(error);
        save.disabled = false;
      }
    });

    const heading = document.createElement("h3");
    heading.textContent = "Saved Partners";
    adminContent.append(heading);

    const snapshot = await get(ref(database, "partners"));

    if (!snapshot.exists()) {
      adminContent.append(
        document.createTextNode("No partners recorded yet.")
      );
      return;
    }

    Object.entries(snapshot.val()).forEach(([id, partner]) => {
      const item = document.createElement("div");

      item.style.cssText =
        "background:#222;padding:15px;margin:12px 0;border-radius:8px;";

      const name = document.createElement("h3");
      name.textContent = partner.name || "Unnamed partner";

      const details = document.createElement("p");
      details.textContent =
        "Type: " + (partner.type || "Not specified") +
        " | Commission: " + (partner.commission || 0) + "%";

      const website = document.createElement("p");
      website.textContent = partner.website || "";

      item.append(name, details, website);

      item.append(
        makeButton("DELETE PARTNER", async () => {
          if (!confirm("Delete this partner record?")) return;

          try {
            checkOwner();
            await remove(ref(database, "partners/" + id));
            await showPartnerships();
          } catch (error) {
            showError(error);
          }
        })
      );

      adminContent.append(item);
    });

  } catch (error) {
    console.error("Partnership error:", error);
    adminContent.textContent = error.message;
  }
}

// =====================================
// FINANCES
// =====================================

async function showFinance() {
  try {
    checkOwner();

    showSection(
      "Finances & Commissions",
      "Record payments, earnings, commissions, expenses and withdrawals."
    );

    const form = document.createElement("form");

    form.append(
      makeSelect("Transaction type", "type", [
        ["income", "Income received"],
        ["commission", "Partner commission"],
        ["expense", "Business expense"],
        ["withdrawal", "Withdrawal"]
      ]),
      makeField("Amount", "amount", "number", true),
      makeSelect("Currency", "currency", [
        ["UGX", "UGX"],
        ["USD", "USD"]
      ]),
      makeField("Source or partner name", "source", "text", true),
      makeField("Payment reference", "reference"),
      makeField("Notes", "notes")
    );

    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = "SAVE FINANCIAL RECORD";

    form.append(save);
    adminContent.append(form);

    form.addEventListener("submit", async event => {
      event.preventDefault();

      try {
        checkOwner();

        const data = Object.fromEntries(
          new FormData(form).entries()
        );

        const amount = Number(data.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Enter an amount greater than zero.");
        }

        save.disabled = true;

        const id = crypto.randomUUID();

        await set(ref(database, "finance/" + id), {
          type: data.type,
          amount,
          currency: data.currency,
          source: data.source,
          reference: data.reference || "",
          notes: data.notes || "",
          status: "recorded",
          createdAt: Date.now()
        });

        alert("Financial record saved.");
        await showFinance();

      } catch (error) {
        showError(error);
        save.disabled = false;
      }
    });

    const recordsHeading = document.createElement("h3");
    recordsHeading.textContent = "Financial Records";
    adminContent.append(recordsHeading);

    const snapshot = await get(ref(database, "finance"));

    if (!snapshot.exists()) {
      adminContent.append(
        document.createTextNode("No financial records yet.")
      );
      return;
    }

    const records = Object.entries(snapshot.val())
      .map(([id, record]) => ({ id, ...record }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const totals = {};

    records.forEach(record => {
      const currency = record.currency || "UGX";

      if (!totals[currency]) {
        totals[currency] = {
          income: 0,
          commission: 0,
          expense: 0,
          withdrawal: 0
        };
      }

      if (totals[currency][record.type] !== undefined) {
        totals[currency][record.type] += Number(record.amount) || 0;
      }
    });

    const summary = document.createElement("div");

    summary.style.cssText =
      "background:#222;padding:15px;margin:15px 0;border-radius:8px;";

    const summaryHeading = document.createElement("h3");
    summaryHeading.textContent = "Recorded Totals";
    summary.append(summaryHeading);

    Object.entries(totals).forEach(([currency, values]) => {
      const line = document.createElement("p");

      const net =
        values.income + values.commission -
        values.expense - values.withdrawal;

      line.textContent =
        currency +
        " | Income: " + values.income.toLocaleString() +
        " | Commissions: " + values.commission.toLocaleString() +
        " | Expenses: " + values.expense.toLocaleString() +
        " | Withdrawals: " + values.withdrawal.toLocaleString() +
        " | Recorded balance: " + net.toLocaleString();

      summary.append(line);
    });

    adminContent.append(summary);

    records.forEach(record => {
      const item = document.createElement("div");

      item.style.cssText =
        "background:#222;padding:15px;margin:12px 0;border-radius:8px;";

      const title = document.createElement("h3");
      title.textContent = (record.type || "Transaction").toUpperCase();

      const amount = document.createElement("p");
      amount.textContent =
        (record.currency || "UGX") + " " +
        Number(record.amount || 0).toLocaleString();

      const source = document.createElement("p");
      source.textContent =
        "Source: " + (record.source || "Not specified");

      const reference = document.createElement("p");
      reference.textContent =
        "Reference: " + (record.reference || "None");

      const date = document.createElement("p");
      date.textContent =
        "Recorded: " +
        (record.createdAt
          ? new Date(record.createdAt).toLocaleString()
          : "Unknown");

      item.append(title, amount, source, reference, date);

      if (record.notes) {
        const notes = document.createElement("p");
        notes.textContent = "Notes: " + record.notes;
        item.append(notes);
      }

      item.append(
        makeButton("DELETE RECORD", async () => {
          if (!confirm("Delete this financial record?")) return;

          try {
            checkOwner();
            await remove(ref(database, "finance/" + record.id));
            await showFinance();
          } catch (error) {
            showError(error);
          }
        })
      );

      adminContent.append(item);
    });

  } catch (error) {
    console.error("Finance error:", error);
    adminContent.textContent = error.message;
  }
}

// =====================================
// OWNER LOGIN
// =====================================

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (loginInProgress) return;

  loginInProgress = true;
  loginButton.disabled = true;
  loginButton.textContent = "SIGNING IN...";
  message.textContent = "Connecting to your account...";

  try {
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      throw new Error("Enter your email and password.");
    }

    const result = await loginUser(email, password);

    if (!result || !result.user) {
      throw new Error("Firebase did not return a signed-in account.");
    }

    if (!isOwner(result.user)) {
      await logoutUser();

      throw new Error(
        "This account is signed in, but it does not have owner permission."
      );
    }

    passwordInput.value = "";
    message.textContent = "Login successful.";

    showDashboard();

    showSection(
      "Administration Dashboard",
      "Welcome. Select an administration section."
    );

  } catch (error) {
    console.error("Owner login error:", error);

    message.textContent =
      "LOGIN ERROR: " +
      (error.code || error.message || "Unknown error");

    showLogin();

  } finally {
    loginInProgress = false;
    loginButton.disabled = false;
    loginButton.textContent = "LOGIN";
  }
});

// =====================================
// FIREBASE AUTHENTICATION STATE
// =====================================

try {
  monitorUser(user => {
    authReady = true;

    if (user && isOwner(user)) {
      showDashboard();

      if (!adminContent.textContent.trim()) {
        showSection(
          "Administration Dashboard",
          "Welcome. Select an administration section."
        );
      }

    } else if (!loginInProgress) {
      showLogin();

      if (user) {
        logoutUser().catch(error => {
          message.textContent = error.message;
        });
      }
    }
  });

} catch (error) {
  console.error("Authentication state error:", error);
  message.textContent =
    "AUTHENTICATION ERROR: " + error.message;
}

// =====================================
// DASHBOARD BUTTONS
// =====================================

document.getElementById("logoutButton").addEventListener("click", async () => {
  try {
    await logoutUser();
    passwordInput.value = "";
    message.textContent = "You have logged out.";
    showLogin();
  } catch (error) {
    showError(error);
  }
});

document.getElementById("videosButton").addEventListener("click", showVideos);

document.getElementById("partnersButton").addEventListener("click", showPartnerships);

document.getElementById("financeButton").addEventListener("click", showFinance);

document.getElementById("siteButton").addEventListener("click", () => {
  try {
    checkOwner();

    showSection(
      "Site Administration",
      "Website settings will be connected next."
    );
  } catch (error) {
    showError(error);
  }
});

// =====================================
// INITIAL SCREEN
// =====================================

showLogin();
