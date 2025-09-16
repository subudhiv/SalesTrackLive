import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Function to get authenticated user session
async function getAuthenticatedUser() {
  try {
    // Get the cookie store
    const cookieStore = await cookies();
    
    // Create a Supabase client using SSR package
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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
    
    return user;
  } catch (error) {
    console.error('Error verifying authentication:', error);
    throw new Error('Authentication verification failed');
  }
}

// Get user's role from profiles
async function getUserRole(userId: string) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  
  const { data, error } = await supabase
    .from('profiles')
    .select('role, id')
    .eq('id', userId)
    .single();
  
  if (error) {
    console.error('Error fetching user role:', error);
    throw new Error('Failed to fetch user role');
  }
  
  return { role: data?.role, profileId: data?.id };
}

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const user = await getAuthenticatedUser();
    const { role, profileId } = await getUserRole(user.id);
    
    // Initialize Supabase client with service role for admin operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    const searchParams = request.nextUrl.searchParams;
    const roleFilter = searchParams.get('role') || null;
    
    // Filter by role if provided
    let query = supabase
      .from('profiles')
      .select('*');
    
    // Apply role filter if specified
    if (roleFilter) {
      query = query.eq('role', roleFilter);
    }
    
    // Handle access control based on user role
    if (role === 'admin') {
      // Admins can see all profiles
      query = query.eq('admin_id', user.id);
    } else if (role === 'manager') {
      // Managers can only see their managed merchandisers
      if (roleFilter && roleFilter !== 'merchandiser') {
        // Managers can only see merchandisers, so return empty if filtering for others
        return NextResponse.json([]);
      }
      
      // If we're here, either no role filter or filtering for merchandisers
      // Get the manager's merchandisers
      const { data: managedMerchandisers, error: mmError } = await supabase
        .from('manager_managed_merchandisers')
        .select('merchandiser_id')
        .eq('manager_id', profileId);
      
      if (mmError) {
        console.error('Error fetching managed merchandisers:', mmError);
        return NextResponse.json(
          { error: mmError.message },
          { status: 500 }
        );
      }
      
      // Extract merchandiser IDs and fetch their profiles
      const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
      
      if (merchandiserIds.length === 0) {
        // No merchandisers assigned to this manager
        return NextResponse.json([]);
      }
      
      query = query.in('id', merchandiserIds);
    } else {
      // Other roles (merchandisers, etc.) cannot list users
      return NextResponse.json(
        { error: 'Unauthorized to list users' },
        { status: 403 }
      );
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching profiles:', error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Unexpected error in profiles API:', error);
    
    if (error.message === 'Not authenticated' || 
        error.message === 'Invalid authentication' || 
        error.message === 'Authentication verification failed') {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}