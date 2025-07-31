import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const initialize = request.nextUrl.searchParams.get('initialize') === 'true';
    const admin_id = request.nextUrl.searchParams.get('admin_id');
    
    console.log(`GET /api/profiles/${userId} - initialize=${initialize}, admin_id=${admin_id}`);
    
    if (!userId) {
      console.error("GET /api/profiles - No user ID provided");
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    // Initialize Supabase client with service role for admin operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    // First check if the profile exists
    let query = supabase
      .from('profiles')
      .select('*')
      .eq('id', userId);
    
    // If admin_id is provided, use it to filter results
    if (admin_id) {
      query = query.eq('admin_id', admin_id);
    }
    
    const { data: profileData, error: profileError } = await query.single();
    
    if (profileError) {
      console.error(`GET /api/profiles/${userId} - Error fetching profile:`, profileError);
    } else {
      console.log(`GET /api/profiles/${userId} - Profile found:`, profileData?.id);
    }
    
    if (initialize) {
      if (profileError || !profileData) {
        console.log(`Profile not found for user ${userId}, creating new profile`);
        
        // Create a new profile
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .upsert({
            id: userId,
            admin_id: userId, // User is their own admin
            role: 'admin',
            email: 'unknown@example.com', // Default email to avoid null constraint
            createdat: new Date().toISOString(),
            updatedat: new Date().toISOString()
          })
          .select()
          .single();
        
        if (createError) {
          console.error(`Error creating profile for user ${userId}:`, createError);
          return NextResponse.json(
            { error: `Failed to create profile: ${createError.message}` },
            { status: 500 }
          );
        }
        
        console.log(`Successfully created profile for user ${userId}`);
        return NextResponse.json(newProfile);
      } 
      else if (!profileData.admin_id) {
        console.log(`Profile found for user ${userId} but admin_id not set, updating profile`);
        
        // Update the profile to set admin_id
        const { data: updatedProfile, error: updateError } = await supabase
          .from('profiles')
          .update({
            admin_id: userId, // User is their own admin
            role: profileData.role || 'admin',
            updatedat: new Date().toISOString()
          })
          .eq('id', userId)
          .select()
          .single();
        
        if (updateError) {
          console.error(`Error updating profile for user ${userId}:`, updateError);
          return NextResponse.json(
            { error: `Failed to update profile: ${updateError.message}` },
            { status: 500 }
          );
        }
        
        console.log(`Successfully updated profile for user ${userId}`);
        return NextResponse.json(updatedProfile);
      }
      else {
        console.log(`Profile already exists for user ${userId} with admin_id set to ${profileData.admin_id}`);
        return NextResponse.json(profileData);
      }
    } 
    else {
      // Just return the profile data
      if (profileError) {
        return NextResponse.json(
          { error: `Profile not found: ${profileError.message}` },
          { status: 404 }
        );
      }
      
      return NextResponse.json(profileData);
    }
  } catch (error: any) {
    console.error('Unexpected error in profile API:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    // Get profile data from request body
    let profileData;
    try {
      profileData = await request.json();
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }
    
    console.log(`POST /api/profiles/${userId} - Creating/updating profile with data:`, profileData);
    
    // Initialize Supabase client with service role for admin operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    // Ensure required fields
    const profile = {
      id: userId,
      admin_id: profileData.admin_id || userId,
      role: profileData.role || 'admin',
      fullname: profileData.fullname || '',
      email: profileData.email || 'unknown@example.com', // Default email to avoid null constraint
      access_code: profileData.access_code || Math.floor(100000 + Math.random() * 900000).toString(),
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
      ...profileData // Include any other fields from the request
    };
    
    // Upsert the profile (create or update)
    const { data: upsertedProfile, error: upsertError } = await supabase
      .from('profiles')
      .upsert(profile)
      .select()
      .single();
    
    if (upsertError) {
      console.error(`Error upserting profile for user ${userId}:`, upsertError);
      return NextResponse.json(
        { error: `Failed to create/update profile: ${upsertError.message}` },
        { status: 500 }
      );
    }
    
    console.log(`Successfully created/updated profile for user ${userId}`);
    return NextResponse.json(upsertedProfile);
  } catch (error: any) {
    console.error('Unexpected error in profile API:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred' },
      { status: 500 }
    );
  }
} 