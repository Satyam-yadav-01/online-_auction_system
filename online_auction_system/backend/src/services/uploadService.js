import cloudinary from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';

export const uploadToCloudinary = (buffer, folder = 'auctions') =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `online-auction/${folder}`, resource_type: 'image' },
      (error, result) => {
        if (error) reject(new AppError('Image upload failed', 500));
        else resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });

export const uploadMultipleImages = async (files, folder = 'auctions') => {
  if (!files || files.length === 0) return [];
  const uploads = files.map((file) => uploadToCloudinary(file.buffer, folder));
  return Promise.all(uploads);
};

export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Cloudinary delete error:', error.message);
  }
};

export const deleteMultipleImages = async (images) => {
  if (!images?.length) return;
  await Promise.all(images.map((img) => deleteFromCloudinary(img.publicId)));
};
