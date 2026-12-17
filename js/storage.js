
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

import { storage, auth } from "./firebase.js";

// Upload a video, image or other file
export function uploadFile(file, folder = "videos", onProgress = () => {}) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in before uploading.");
  }

  if (!file) {
    throw new Error("No file selected.");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

  const filePath = `${folder}/${user.uid}/${Date.now()}_${safeName}`;

  const fileRef = ref(storage, filePath);

  const uploadTask = uploadBytesResumable(fileRef, file);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress =
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100;

        onProgress(progress);
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(
            uploadTask.snapshot.ref
          );

          resolve({
            name: file.name,
            path: filePath,
            url: downloadURL,
            size: file.size,
            contentType: file.type
          });
        } catch (error) {
          reject(error);
        }
      }
    );
  });
}

// Delete an uploaded file
export function deleteUploadedFile(filePath) {
  return deleteObject(ref(storage, filePath));
}

// Get a file's download URL
export function getFileURL(filePath) {
  return getDownloadURL(ref(storage, filePath));
}
