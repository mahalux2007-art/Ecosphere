import multer from 'multer';
import { ApiError } from '../utils/apiResponse.js';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(new ApiError(400, 'Only JPEG, PNG and WebP images are allowed.'));
    return;
  }
  cb(null, true);
}

const multerUpload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter,
});

// Wrap multer's single-file middleware so its errors (file too large,
// wrong field name, etc.) flow through the same error envelope as the
// rest of the API instead of multer's default plaintext response.
export function uploadSingleImage(fieldName = 'image') {
  const handler = multerUpload.single(fieldName);
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(400, 'Image exceeds the 5MB upload limit.'));
        }
        return next(new ApiError(400, `Upload error: ${err.message}`));
      }
      return next(err);
    });
  };
}
