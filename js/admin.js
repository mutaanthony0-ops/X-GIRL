
import { auth, database } from "./firebase.js";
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

function field(label, name, type = "text", required = false) {
  const wrapper = document.createElement("div");
  const caption = document.createElement("label");
  const input = document.createElement("input");

  caption.textContent = label;
  input.name = name;
  input.type = type;
  input.required = required;
  input.placeholder = label;

  Object.assign(input.style, {
    width: "100%",
    padding: "12px",
    margin: "7px 0 14px",
    background: "#090909",
    color: "white",
    border: "1px solid #555",
    borderRadius: "6px"
  });

  wrapper.append(caption, input);
  return wrapper;
}

function button(label, callback) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", callback);
  return element;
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
  showSection("Video Management", "Add and publish videos.");

  const form = document.createElement("form");

  form.append(
    field("Video title", "title", "text", true),
    field("DoodStream video link", "videoURL", "url", true),
    field("Cover image URL", "thumbnailURL", "url", true),
    field("Category", "category"),
    field("Description", "description"),
    field("Creator name", "creatorName"),
    field("Creator email (private)", "creatorEmail", "email")
  );

  const save = document.createElement("button");
  save.textContent = "SAVE VIDEO";
  save.type = "submit";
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
      const empty = document.createElement("p");
      empty.textContent = "No videos added yet.";
      adminContent.append(empty);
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
        item.append(button("PUBLISH VIDEO", async () => {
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

      item.append(button("DELETE VIDEO", async () => {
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
    const errorText = document.createElement("p");
    errorText.textContent = error.message;
    adminContent.append(errorText);
  }
}

async function showPartnerships() {
  checkOwner();
  showSection("Partnership Management", "Record partner platforms and their commercial agreements.");

  const form = document.createElement("form");

  form.append(
    field("Partner platform name", "name", "text", true),
    field("Partner website", "website", "url", true),
    field("Partnership type", "type", "text", true),
    field("Commission rate (%)", "commission", "number"),
    field("Tracking or referral link", "trackingLink", "url"),
    field("Agreement or terms URL", "termsURL", "url"),
    field("Notes", "notes")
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
      const empty = document.createElement("p");
      empty.textContent = "No partners recorded yet.";
      adminContent.append(empty);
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

      item.append(button("DELETE PARTNER", async () => {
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
    const errorText = document.createElement("p");
    errorText.textContent = error.message;
    adminContent.append(errorText);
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
  } catch (error) {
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

document.getElementById("financeButton").addEventListener("click", () => {
  showSection("Finances & Commissions", "Financial tracking will be connected next.");
});

document.getElementById("siteButton").addEventListener("click", () => {
  showSection("Site Administration", "Website settings will be connected next.");
});
