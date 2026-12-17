
import { database } from "./firebase.js";
import { loginUser, logoutUser, monitorUser } from "./auth.js";
import { isOwner } from "./owner.js";

import {
  getAllVideos,
  addVideo,
  publishVideo,
  deleteVideo
} from "./videos.js";

import {
  ref,
  get,
  set,
  remove
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const message = document.getElementById("message");
const adminContent = document.getElementById("adminContent");

function showLogin() {
  loginPanel.style.display = "block";
  dashboard.style.display = "none";
}

function showDashboard() {
  loginPanel.style.display = "none";
  dashboard.style.display = "block";
}

function checkOwner() {
  if (!isOwner()) throw new Error("Owner access required.");
}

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

function showSection(title, description) {
  adminContent.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = title;

  const paragraph = document.createElement("p");
  paragraph.textContent = description;

  adminContent.append(heading, paragraph);
}

async function showVideos() {
  checkOwner();
  showSection("Video Management", "Add, review and publish videos.");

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

  form.addEventListener("submit", async event => {
    event.preventDefault();

    try {
      checkOwner();
      await addVideo(Object.fromEntries(new FormData(form).entries()));
      alert("Video saved privately.");
      form.reset();
      await showVideos();
    } catch (error) {
      alert(error.message);
    }
  });

  adminContent.append(form);

  const heading = document.createElement("h3");
  heading.textContent = "Saved Videos";
  adminContent.append(heading);

  try {
    const videos = await getAllVideos();

    if (!videos.length) {
      adminContent.append(document.createTextNode("No videos added yet."));
      return;
    }

    videos.forEach(video => {
      const item = document.createElement("div");
      item.style.cssText = "background:#222;padding:15px;margin:12px 0;border-radius:8px;";

      const title = document.createElement("h3");
      title.textContent = video.title || "Untitled";

      const status = document.createElement("p");
      status.textContent = "Status: " + (video.status || "pending");

      const creator = document.createElement("p");
      creator.textContent = "Creator: " + (video.creatorName || "Not specified");

      const email = document.createElement("p");
      email.textContent = "Private email: " + (video.creatorEmail || "Not supplied");

      item.append(title, status, creator, email);

      if (video.thumbnailURL) {
        const image = document.createElement("img");
        image.src = video.thumbnailURL;
        image.alt = "Video cover";
        image.style.maxWidth = "180px";
        item.append(image);
      }

      if (video.status !== "published") {
        item.append(makeButton("PUBLISH VIDEO", async () => {
          try {
            checkOwner();
            await publishVideo(video.id);
            alert("Video published.");
            await showVideos();
          } catch (error) {
            alert(error.message);
          }
        }));
      }

      item.append(makeButton("DELETE VIDEO", async () => {
        if (!confirm("Delete this video permanently?")) return;

        try {
          checkOwner();
          await deleteVideo(video.id);
          await showVideos();
        } catch (error) {
          alert(error.message);
        }
      }));

      adminContent.append(item);
    });
  } catch (error) {
    adminContent.append(document.createTextNode(error.message));
  }
}

async function showPartnerships() {
  checkOwner();
  showSection("Partnership Management", "Record partner platforms and their commercial agreements.");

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

  form.addEventListener("submit", async event => {
    event.preventDefault();

    try {
      checkOwner();
      const data = Object.fromEntries(new FormData(form).entries());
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
      form.reset();
      await showPartnerships();
    } catch (error) {
      alert(error.message);
    }
  });

  adminContent.append(form);

  const heading = document.createElement("h3");
  heading.textContent = "Saved Partners";
  adminContent.append(heading);

  try {
    const snapshot = await get(ref(database, "partners"));

    if (!snapshot.exists()) {
      adminContent.append(document.createTextNode("No partners recorded yet."));
      return;
    }

    Object.entries(snapshot.val()).forEach(([id, partner]) => {
      const item = document.createElement("div");
      item.style.cssText = "background:#222;padding:15px;margin:12px 0;border-radius:8px;";

      const name = document.createElement("h3");
      name.textContent = partner.name || "Unnamed partner";

      const details = document.createElement("p");
      details.textContent =
        "Type: " + (partner.type || "Not specified") +
        " | Commission: " + (partner.commission || 0) + "%";

      const website = document.createElement("p");
      website.textContent = partner.website || "";

      item.append(name, details, website);

      item.append(makeButton("DELETE PARTNER", async () => {
        if (!confirm("Delete this partner record?")) return;

        try {
          checkOwner();
          await remove(ref(database, "partners/" + id));
          await showPartnerships();
        } catch (error) {
          alert(error.message);
        }
      }));

      adminContent.append(item);
    });
  } catch (error) {
    adminContent.append(document.createTextNode(error.message));
  }
}

async function showFinance() {
  checkOwner();
  showSection("Finances & Commissions", "Record actual payments, earnings, commissions, expenses and withdrawals.");

  const form = document.createElement("form");

  const typeWrapper = document.createElement("div");
  const typeLabel = document.createElement("label");
  const typeSelect = document.createElement("select");

  typeLabel.textContent = "Transaction type";
  typeSelect.name = "type";

  [
    ["income", "Income received"],
    ["commission", "Partner commission"],
    ["expense", "Business expense"],
    ["withdrawal", "Withdrawal"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    typeSelect.append(option);
  });

  typeSelect.style.cssText =
    "width:100%;padding:12px;margin:7px 0 14px;background:#090909;color:white;border:1px solid #555;border-radius:6px;";

  typeWrapper.append(typeLabel, typeSelect);

  const currencyWrapper = document.createElement("div");
  const currencyLabel = document.createElement("label");
  const currencySelect = document.createElement("select");

  currencyLabel.textContent = "Currency";
  currencySelect.name = "currency";

  [["UGX", "UGX"], ["USD", "USD"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    currencySelect.append(option);
  });

  currencySelect.style.cssText = typeSelect.style.cssText;
  currencyWrapper.append(currencyLabel, currencySelect);

  form.append(
    typeWrapper,
    makeField("Amount", "amount", "number", true),
    currencyWrapper,
    makeField("Source or partner name", "source", "text", true),
    makeField("Payment reference", "reference"),
    makeField("Notes", "notes")
  );

  const save = document.createElement("button");
  save.type = "submit";
  save.textContent = "SAVE FINANCIAL RECORD";
  form.append(save);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    try {
      checkOwner();

      const data = Object.fromEntries(new FormData(form).entries());
      const amount = Number(data.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid amount greater than zero.");
      }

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
      form.reset();
      await showFinance();
    } catch (error) {
      alert(error.message);
    }
  });

  adminContent.append(form);

  const recordsHeading = document.createElement("h3");
  recordsHeading.textContent = "Financial Records";
  adminContent.append(recordsHeading);

  try {
    const snapshot = await get(ref(database, "finance"));

    if (!snapshot.exists()) {
      adminContent.append(document.createTextNode("No financial records yet."));
      return;
    }

    const records = Object.entries(snapshot.val())
      .map(([id, record]) => ({ id, ...record }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const totals = {};

    records.forEach(record => {
      const currency = record.currency || "UGX";
      if (!totals[currency]) {
        totals[currency] = { income: 0, commission: 0, expense: 0, withdrawal: 0 };
      }

      if (totals[currency][record.type] !== undefined) {
        totals[currency][record.type] += Number(record.amount) || 0;
      }
    });

    const summary = document.createElement("div");
    summary.style.cssText = "background:#222;padding:15px;margin:15px 0;border-radius:8px;";

    const summaryHeading = document.createElement("h3");
    summaryHeading.textContent = "Recorded Totals";
    summary.append(summaryHeading);

    Object.entries(totals).forEach(([currency, values]) => {
      const line = document.createElement("p");
      const net = values.income + values.commission - values.expense - values.withdrawal;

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
      item.style.cssText = "background:#222;padding:15px;margin:12px 0;border-radius:8px;";

      const title = document.createElement("h3");
      title.textContent = (record.type || "Transaction").toUpperCase();

      const amount = document.createElement("p");
      amount.textContent =
        (record.currency || "UGX") + " " +
        Number(record.amount || 0).toLocaleString();

      const source = document.createElement("p");
      source.textContent = "Source: " + (record.source || "Not specified");

      const reference = document.createElement("p");
      reference.textContent = "Reference: " + (record.reference || "None");

      const date = document.createElement("p");
      date.textContent = "Recorded: " +
        new Date(record.createdAt).toLocaleString();

      item.append(title, amount, source, reference, date);

      if (record.notes) {
        const notes = document.createElement("p");
        notes.textContent = "Notes: " + record.notes;
        item.append(notes);
      }

      item.append(makeButton("DELETE RECORD", async () => {
        if (!confirm("Delete this financial record?")) return;

        try {
          checkOwner();
          await remove(ref(database, "finance/" + record.id));
          await showFinance();
        } catch (error) {
          alert(error.message);
        }
      }));

      adminContent.append(item);
    });
  } catch (error) {
    adminContent.append(document.createTextNode(error.message));
  }
}

document.getElementById("ownerLoginForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const email = document.getElementById("ownerEmail").value.trim();
    const password = document.getElementById("ownerPassword").value;

    const result = await loginUser(email, password);

    if (!isOwner(result.user)) {
      await logoutUser();
      message.textContent = "Access denied.";
      return;
    }

    message.textContent = "";
    document.getElementById("ownerPassword").value = "";
    showDashboard();
  } catch {
    message.textContent = "Login failed. Check your credentials.";
  }
});

monitorUser(user => {
  if (user && isOwner(user)) {
    showDashboard();
  } else {
    showLogin();
    if (user) logoutUser();
  }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  await logoutUser();
  showLogin();
});

document.getElementById("videosButton").addEventListener("click", showVideos);
document.getElementById("partnersButton").addEventListener("click", showPartnerships);
document.getElementById("financeButton").addEventListener("click", showFinance);

document.getElementById("siteButton").addEventListener("click", () => {
  showSection("Site Administration", "Website settings will be connected next.");
});
