import asyncHandler from 'express-async-handler';
import streamifier from 'streamifier';
import cloudinary, { cloudinaryConfigured } from '../config/cloudinary.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';

function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
}

// POST /api/uploads/image — generic image upload used by the reports and
// listings "create" flows. The client uploads first, gets a URL back, then
// sends that URL as `imageUrl` in the report/listing payload.
export const uploadImage = asyncHandler(async (req, res) => {
  if (!cloudinaryConfigured) {
    throw new ApiError(503, 'Image uploads are not configured on this server (missing Cloudinary credentials).');
  }
  if (!req.file) {
    throw new ApiError(400, 'No image file was provided (expected multipart field "image").');
  }

  try {
    const result = await uploadBufferToCloudinary(req.file.buffer, 'ecosphere');
    sendSuccess(res, {
      statusCode: 201,
      message: 'Image uploaded',
      data: { url: result.secure_url, publicId: result.public_id },
    });
  } catch (err) {
    throw new ApiError(502, `Image upload failed: ${err.message}`);
  }
});
