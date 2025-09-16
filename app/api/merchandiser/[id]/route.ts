import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Initialize Supabase clients with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// Define type for profile data
interface ProfileData {
  fullname?: string;
  email?: string;
  phone?: string;
  region?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  experience_years?: string | null;
  education?: string | null;
  assigned_area?: string;
  transport_mode?: string;
  bank_details?: string | null;
  emergency_contact?: string | null;
  notes?: string | null;
  updatedat: string;
  [key: string]: any; // Allow any string key for dynamic access
}

// Define type for changes
interface ChangeRecord {
  from: any;
  to: any;
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    console.log(`PUT /api/merchandiser/${id} - Updating merchandiser`);
    
    // Parse the request body
    const data = await request.json();
    console.log('Request data:', data);
    
    // Create profile data object - convert to snake_case for database
    const profileData: ProfileData = {
      fullname: data.fullName,
      email: data.email,
      phone: data.phone,
      region: data.region,
      address: data.address,
      city: data.city,
      state: data.state,
      postal_code: data.postalCode,
      experience_years: data.experience || null,
      education: data.education || null,
      assigned_area: data.assignedArea,
      transport_mode: data.transportMode,
      bank_details: data.bankDetails || null,
      emergency_contact: data.emergencyContact || null,
      notes: data.notes || null,
      updatedat: new Date().toISOString()
    };
    
    console.log('Profile data to update:', profileData);
    
    // First check if the profile exists
    const { data: existingProfile, error: checkError } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();
      
    if (checkError) {
      console.error("Error checking if profile exists:", checkError);
      return NextResponse.json({ error: "Failed to find merchandiser profile" }, { status: 404 });
    }
    
    if (!existingProfile) {
      console.error("Profile not found:", id);
      return NextResponse.json({ error: "Merchandiser profile not found" }, { status: 404 });
    }
    
    console.log("Found existing profile:", existingProfile.id);
    
    // Log the differences between old and new data (for debugging)
    const changes: Record<string, ChangeRecord> = {};
    Object.keys(profileData).forEach(key => {
      if (existingProfile[key] !== profileData[key] && profileData[key] !== undefined) {
        changes[key] = {
          from: existingProfile[key],
          to: profileData[key]
        };
      }
    });
    
    if (Object.keys(changes).length > 0) {
      console.log('Changes to be applied:', changes);
    } else {
      console.log('No changes detected');
    }
    
    // Use admin client for update to bypass RLS policies
    const { data: result, error } = await adminClient
      .from("profiles")
      .update(profileData)
      .eq("id", id)
      .select();

    if (error) {
      console.error("Error updating merchandiser profile:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    console.log('Update successful:', result);
    return NextResponse.json({ data: result });
  } catch (error) {
    console.error("Exception during merchandiser update:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
} 