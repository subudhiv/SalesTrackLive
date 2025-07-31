'use server';

import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.NEXT_PUBLIC_CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Uploads an image to Cloudinary
 * @param file File or base64 string to upload
 * @param folder Optional folder name to upload to
 * @returns Cloudinary upload response with image URL
 */
export async function uploadImage(file: string | File, folder: string = 'products'): Promise<{ url: string, public_id: string }> {
  try {
    // Handle base64 data string
    if (typeof file === 'string' && file.startsWith('data:image')) {
      const uploadResponse = await cloudinary.uploader.upload(file, {
        folder,
        resource_type: 'image',
        // Optionally add transformations
        transformation: [
          { width: 800, crop: 'limit' },
          { quality: 'auto' }
        ]
      });
      
      return {
        url: uploadResponse.secure_url,
        public_id: uploadResponse.public_id
      };
    }
    
    // For file objects, create a FormData and use the upload API
    if (file instanceof File) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'ml_default');
      formData.append('folder', folder);
      
      const response = await fetch(`https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`, {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to upload image');
      }
      
      return {
        url: data.secure_url,
        public_id: data.public_id
      };
    }
    
    throw new Error('Invalid file format. Please provide a valid image file or base64 string.');
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    throw error;
  }
}

/**
 * Delete an image from Cloudinary
 * @param publicId The public ID of the image to delete
 * @returns Success status of deletion
 */
export async function deleteImage(publicId: string): Promise<boolean> {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === 'ok';
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    return false;
  }
} 