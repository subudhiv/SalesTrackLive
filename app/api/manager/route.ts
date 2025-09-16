import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { cookies } from 'next/headers';

// Initialize Supabase clients
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Admin client for operations requiring elevated privileges
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// Function to get authenticated user session
async function getAuthenticatedUser() {
  try {
    // Get the cookie store
    const cookieStore = await cookies();
    
    // Create a Supabase client using SSR package
    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          get: (name) => cookieStore.get(name)?.value,
          set: () => {}, // This is a read-only client for API routes
          remove: () => {}, // This is a read-only client for API routes
        },
      }
    );
    
    // Get session and user data
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      console.log("No session found");
      throw new Error('Not authenticated');
    }
    
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.log("User error or missing user:", userError);
      throw new Error('Invalid authentication');
    }
    
    console.log("Authenticated as user:", user.email);
    return user;
  } catch (error) {
    console.error('Error verifying authentication:', error);
    throw new Error('Authentication verification failed');
  }
}

export async function POST(request: Request) {
  try {
    console.log('POST /api/manager - Request received');
    
    // Get authenticated user (admin)
    const admin = await getAuthenticatedUser();
    const adminId = admin.id;
    
    console.log(`Admin ID: ${adminId}`);
    
    // Parse the request body
    const data = await request.json();
    console.log('Request data:', data);
    
    // Extract the managedMerchandisers array
    const { managedMerchandisers, ...profileData } = data;
    
    if (!managedMerchandisers || managedMerchandisers.length === 0) {
      return NextResponse.json({ 
        error: `At least one merchandiser must be selected for the manager to manage.` 
      }, { status: 400 });
    }
    
    // Check if email already exists in profiles
    const { data: existingProfiles, error: profileCheckError } = await adminClient
      .from('profiles')
      .select('id, email')
      .eq('email', data.email)
      .limit(1);
    
    if (profileCheckError) {
      console.error("Error checking existing profiles:", profileCheckError);
      return NextResponse.json({ error: "Failed to check for existing email: " + profileCheckError.message }, { status: 500 });
    }
    
    if (existingProfiles && existingProfiles.length > 0) {
      console.log(`User with email ${data.email} already exists in profiles table`);
      return NextResponse.json({ 
        error: `A user with email ${data.email} already exists. Please use a different email address.` 
      }, { status: 400 });
    }
    
    // Generate access code for the manager
    const accessCode = nanoid(8);
    console.log(`Generated access code: ${accessCode}`);
    
    // Start a transaction to ensure both manager creation and relationships are created atomically
    const { data: managerData, error: managerError } = await adminClient.rpc('create_manager_with_team', {
      p_fullname: data.fullName,
      p_email: data.email,
      p_phone: data.phone,
      p_region: data.region,
      p_role: "manager",
      p_admin_id: adminId,
      p_address: data.address,
      p_city: data.city,
      p_state: data.state,
      p_postal_code: data.postalCode,
      p_experience_years: data.experience || null,
      p_education: data.education || null,
      p_assigned_area: data.assignedArea || null,
      p_transport_mode: data.transportMode || null,
      p_bank_details: data.bankDetails || null,
      p_emergency_contact: data.emergencyContact || null,
      p_notes: data.notes || null,
      p_access_code: accessCode,
      p_merchandiser_ids: managedMerchandisers
    });

    if (managerError) {
      console.error("Error creating manager with team:", managerError);
      
      // If the stored procedure doesn't exist yet, fall back to manual implementation
      console.log("Falling back to manual implementation...");
      
      // Create profile record for the manager
      const { data: profileData, error: profileError } = await adminClient
        .from('profiles')
        .insert({
          fullname: data.fullName,
          email: data.email,
          phone: data.phone,
          region: data.region,
          role: "manager",
          admin_id: adminId,
          address: data.address,
          city: data.city,
          state: data.state,
          postal_code: data.postalCode,
          experience_years: data.experience || null,
          education: data.education || null,
          assigned_area: data.assignedArea || null,
          transport_mode: data.transportMode || null,
          bank_details: data.bankDetails || null,
          emergency_contact: data.emergencyContact || null,
          notes: data.notes || null,
          access_code: accessCode,
          createdat: new Date().toISOString(),
          updatedat: new Date().toISOString()
        })
        .select();
        
      if (profileError) {
        console.error("Error creating manager profile:", profileError);
        return NextResponse.json({ error: "Failed to create manager profile: " + profileError.message }, { status: 500 });
      }
      
      console.log('Manager profile created successfully:', profileData);
      
      if (!profileData || profileData.length === 0) {
        console.error("No profile data returned after creation");
        return NextResponse.json({ error: "Failed to create manager: No profile data returned" }, { status: 500 });
      }
      
      const managerId = profileData[0].id;
      
      // Create relationships between manager and merchandisers
      const relationshipsToInsert = managedMerchandisers.map((merchandiserId: string) => ({
        manager_id: managerId,
        merchandiser_id: merchandiserId,
        admin_id: adminId,
        assigned_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      
      const { data: relationshipData, error: relationshipError } = await adminClient
        .from('manager_managed_merchandisers')
        .insert(relationshipsToInsert);
        
      if (relationshipError) {
        console.error("Error creating manager-merchandiser relationships:", relationshipError);
        
        // Delete the manager profile if relationship creation fails
        await adminClient
          .from('profiles')
          .delete()
          .eq('id', managerId);
          
        return NextResponse.json({ 
          error: "Failed to assign merchandisers to manager: " + relationshipError.message 
        }, { status: 500 });
      }
      
      return NextResponse.json({ 
        data: {
          manager: profileData[0],
          managedMerchandisers
        },
        accessCode: accessCode,
        isNewUser: true
      });
    }

    console.log('Manager with team created successfully:', managerData);

    return NextResponse.json({ 
      data: managerData,
      accessCode: accessCode,
      isNewUser: true
    });
    
  } catch (error) {
    console.error("Exception during manager creation:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
      
      // Check for authentication error
      if (errorMessage === 'Not authenticated' || errorMessage === 'Invalid authentication' || errorMessage === 'Authentication verification failed') {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
