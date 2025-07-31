/**
 * Client-side utility for Cloudinary image uploads
 * This file avoids using Node.js specific modules like 'fs'
 */

/**
 * Uploads an image to Cloudinary using the Upload API
 * @param file File to upload
 * @returns Cloudinary upload response with image URL
 */
export async function uploadImageClient(file: File): Promise<{ url: string, public_id: string }> {
  try {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'ml_default';
    
    if (!cloudName) {
      throw new Error('Cloudinary cloud name is not configured');
    }
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'products');
    
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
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
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    throw error;
  }
} 