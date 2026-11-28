import multer from "multer";

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter(_req, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error("Cover image must be JPEG, PNG, WebP, or AVIF.");
      error.status = 400;
      return callback(error);
    }

    return callback(null, true);
  },
});

export const uploadBookCover = upload.single("coverImage");