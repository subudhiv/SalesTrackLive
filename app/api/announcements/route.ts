import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// Helper function to upload image to Cloudinary using client-side approach
async function uploadImageToCloudinary(file: File): Promise<string> {
  try {
    console.log('Uploading image to Cloudinary:', file.name, file.size);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'ml_default'); // Use the same upload preset as company settings
    
    // Upload to Cloudinary using the same approach as company settings
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`, 
      {
        method: 'POST',
        body: formData
      }
    );
    
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      throw new Error(`Failed to upload image: ${errorText}`);
    }
    
    const uploadData = await uploadResponse.json();
    console.log("Cloudinary upload response:", uploadData);
    
    if (!uploadData.secure_url) {
      throw new Error("No secure URL returned from Cloudinary");
    }
    
    return uploadData.secure_url;
  } catch (error) {
    console.error('Error in uploadImageToCloudinary:', error);
    throw error;
  }
}

// GET handler to fetch all announcements
export async function GET(request: NextRequest) {
  try {
    console.log('GET /api/announcements - Fetching announcements');
    
    // Get the query parameters
    const searchParams = request.nextUrl.searchParams;
    const adminId = searchParams.get("admin_id");
    
    // Build query
    let query = adminClient
      .from('announcements')
      .select(`
        *,
        profiles:created_by (id, fullname, email),
        announcement_reads (id, user_id, read_at)
      `)
      .order('createdat', { ascending: false });
    
    // Apply admin_id filter if provided
    if (adminId) {
      query = query.eq('admin_id', adminId);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching announcements:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in announcements API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST handler to create a new announcement
export async function POST(request: NextRequest) {
  try {
    console.log('POST /api/announcements - Creating new announcement');
    
    // Check if the request is multipart/form-data
    const contentType = request.headers.get('content-type') || '';
    
    let announcementData: any = {};
    let imageUrl: string | null = null;
    
    if (contentType.includes('multipart/form-data')) {
      // Handle FormData (with file upload)
      const formData = await request.formData();
      
      // Extract text fields
      announcementData = {
        title: formData.get('title') as string,
        message: formData.get('message') as string,
        priority: formData.get('priority') as string,
        created_by: formData.get('created_by') as string,
        is_active: formData.get('is_active') === 'true',
        admin_id: formData.get('admin_id') as string,
      };
      
      // Handle image upload
      const imageFile = formData.get('image') as File;
      if (imageFile && imageFile.size > 0) {
        console.log('Processing image upload:', imageFile.name, imageFile.size);
        
        // Upload to Cloudinary
        imageUrl = await uploadImageToCloudinary(imageFile);
        console.log('Image uploaded successfully to Cloudinary:', imageUrl);
      }
    } else {
      // Handle JSON request (backward compatibility)
      announcementData = await request.json();
    }
    
    // Add timestamp fields and image URL
    const now = new Date().toISOString();
    const dataWithTimestamps = {
      ...announcementData,
      image_url: imageUrl,
      createdat: now,
      updatedat: now
    };
    
    console.log('Announcement data to be inserted:', dataWithTimestamps);
    
    // Insert the new announcement
    const { data, error } = await adminClient
      .from('announcements')
      .insert(dataWithTimestamps)
      .select()
      .single();
    
    if (error) {
      console.error('Error creating announcement:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    console.log(`Announcement created successfully: ${data.title} (${data.id})`);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Error in announcements API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH handler to update an announcement
export async function PATCH(request: NextRequest) {
  try {
    console.log('PATCH /api/announcements - Updating announcement');
    
    // Get the query parameters
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");
    
    if (!id) {
      return NextResponse.json({ error: "Announcement ID is required" }, { status: 400 });
    }
    
    // Parse request body
    const updateData = await request.json();
    
    // Add updated timestamp
    const dataWithTimestamp = {
      ...updateData,
      updatedat: new Date().toISOString()
    };
    
    console.log(`Updating announcement ${id} with data:`, dataWithTimestamp);
    
    // Update the announcement
    const { data, error } = await adminClient
      .from('announcements')
      .update(dataWithTimestamp)
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating announcement:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    console.log(`Announcement updated successfully: ${data.title} (${data.id})`);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in announcements API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 