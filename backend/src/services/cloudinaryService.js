import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";

function ensureConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured.");
  }
}

export async function uploadBookCover(fileBuffer, mimeType) {
  ensureConfigured();

  if (!Buffer.isBuffer(fileBuffer)) {
    throw new TypeError("A file buffer is required.");
  }

  const dataUri = `data:${mimeType};base64,${fileBuffer.toString("base64")}`;

  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "bookwell/books",
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
    transformation: [
      { width: 1200, height: 1600, crop: "limit" },
      { quality: "auto" },
      { fetch_format: "auto" },
    ],
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
}

export async function deleteBookCover(publicId) {
  ensureConfigured();

  if (!publicId) return { result: "not_found" };

  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
}