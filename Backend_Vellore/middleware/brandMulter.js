import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuid } from "uuid";
import { fileURLToPath } from "url";
import cloudinary from '../config/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const brandUploadDir = path.resolve(__dirname, "..", "uploads", "brands");

// Configure multer to use memory storage
const storage = multer.memoryStorage();

const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|gif|avif|svg|jfif|bmp|heic|heif)$/i;
const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
  "image/bmp": ".bmp",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

// File filter (allow standard image extensions or image/* mimetypes)
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isImageMime = typeof file.mimetype === "string" && file.mimetype.toLowerCase().startsWith("image/");

  if (ALLOWED_EXTENSIONS.test(ext) || isImageMime) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (jpeg, jpg, png, webp, gif, avif, svg) are allowed"));
  }
};

// Save brand logo to local uploads/brands directory
const saveLogoLocally = (file) => {
  if (!fs.existsSync(brandUploadDir)) {
    fs.mkdirSync(brandUploadDir, { recursive: true });
  }
  const rawExt = path.extname(file.originalname || "").toLowerCase();
  const ext = ALLOWED_EXTENSIONS.test(rawExt) ? rawExt : (MIME_TO_EXT[file.mimetype?.toLowerCase()] || ".png");
  const filename = `${uuid()}${ext}`;
  const fullPath = path.join(brandUploadDir, filename);
  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/brands/${filename}`;
};

// Upload to Cloudinary when configured, otherwise fall back to local storage
export const uploadToCloudinary = (file) => {
  const hasCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);

  if (!hasCloudinary) {
    return Promise.resolve(saveLogoLocally(file));
  }

  return new Promise((resolve) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'brands',
        resource_type: 'auto'
      },
      (error, result) => {
        if (error) {
          console.warn("Cloudinary upload failed, falling back to local storage:", error.message);
          return resolve(saveLogoLocally(file));
        }
        resolve(result.secure_url);
      }
    );

    uploadStream.end(file.buffer);
  });
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  }
});
