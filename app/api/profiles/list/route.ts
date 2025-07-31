import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Get admin_id from query params
    const searchParams = request.nextUrl.searchParams;
    const admin_id = searchParams.get('admin_id');
    
    if (!admin_id) {
      return NextResponse.json(
        { error: 'admin_id parameter is required' },
        { status: 400 }
      );
    }

    // Initialize Supabase client with service role for admin operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    console.log(`Fetching profiles with admin_id: ${admin_id}`);
    
    // Fetch merchandisers for the specified admin
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'merchandiser')
      .eq('admin_id', admin_id);
    
    if (error) {
      console.error('Error fetching profiles:', error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    console.log(`Found ${data?.length || 0} merchandisers for admin ${admin_id}`);
    
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Unexpected error in profiles API:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred' },
      { status: 500 }
    );
  }
} 