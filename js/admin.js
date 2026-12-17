
import { auth } from "./firebase.js";
import { loginUser, logoutUser, monitorUser } from "./auth.js";
import { isOwner } from "./owner.js";

import {
  getAllVideos,
  addVideo,
  publishVideo,
  updateVideo,
  deleteVideo
} from "./videos.js";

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

function setMessage(text) {
  message.textContent = text;
}

function field(label, name, type = "text", required = false) {
  const wrapper = document.createElement("div");
  const input = document.createElement("input");
  const caption = document.createElement("label");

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

function makeButton(text, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.addEventListener("click", action);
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
  showSection("Video Management", "Add, review and publish your videos.");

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

  const submit = document.createElement("button");
  submit.type = "submit";
  submit.textContent = "SAVE VIDEO";
  form.append(submit);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!isOwner()) {
      alert("Owner access required.");
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());

    try {
      await addVideo(data);
      alert("Video saved privately. Review it below before publishing.");
      form.reset();
      await showVideos();
    } catch (error) {
      alert(error.message);
    }
  });

  adminContent.append(form);

  const listHeading = document.createElement("h3");
  listHeading.textContent = "Saved Videos";
  adminContent.append(listHeading);

  try {
    const videos = await getAllVideos();

    if (!videos.length) {
      const empty = document.createElement("p");
      empty.textContent = "No videos have been added yet.";
      adminContent.append(empty);
      return;
    }

    videos.forEach(video => {
      const item = document.createElement("div");

      Object.assign(item.style, {
        background: "#222",
        padding: "15px",
        margin: "12px 0",
        borderRadius: "8px"
      });

      const title = document.createElement("h3");
      title.textContent = video.title || "Untitled video";

      const status = document.createElement("p");
      status.textContent = "Status: " + (video.status || "pending");

      const creator = document.createElement("p");
      creator.textContent = "Creator: " + (video.creatorName || "Not specified");

      const email = document.createElement("p");
      email.textContent = "Private creator email: " + (video.creatorEmail || "Not supplied");

      item.append(title, status, creator, email);

      if (video.thumbnailURL) {
        const image = document.createElement("img");
        image.src = video.thumbnailURL;
        image.alt = "Video cover";
        image.style.maxWidth = "180px";
        image.style.display = "block";
        item.append(image);
      }

      if (video.status !== "published") {
        item.append(makeButton("PUBLISH VIDEO", async () => {
          try {
            await publishVideo(video.id);
            alert("Video published.");
            await showVideos();
          } catch (error) {
            alert(error.message);
          }
        }));
      }

      item.append(makeButton("DELETE VIDEO", async () => {
        if (!confirm("Permanently delete this video?")) return;

        try {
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
    errorText.textContent = "Unable to load videos: " + error.message;
    adminContent.append(errorText);
  }
}

document.getElementById("ownerLoginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.getElementById("ownerEmail").value.trim();
  const password = document.getElementById("ownerPassword").value;

  setMessage("Checking owner account...");

  try {
    const result = await loginUser(email, password);

    if (!isOwner(result.user)) {
      await logoutUser();
      setMessage("Access denied. Owner account required.");
      return;
    }

    setMessage("");
    document.getElementById("ownerPassword").value = "";
    showDashboard();
  } catch (error) {
    setMessage("Login failed. Check your email and password.");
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

document.getElementById("partnersButton").addEventListener("click", () => {
  showSection("Partnerships", "Partner management will be connected next.");
});

document.getElementById("financeButton").addEventListener("click", () => {
  showSection("Finances & Commissions", "Financial records and commission tracking will be connected next.");
});

document.getElementById("siteButton").addEventListener("click", () => {
  showSection("Site Administration", "Website administration tools will be connected next.");
});
