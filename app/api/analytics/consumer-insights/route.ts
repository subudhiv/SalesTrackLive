import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(req: NextRequest) {
  try {
    console.log('GET /api/analytics/consumer-insights - Fetching consumer insights data');
    
    // Get query parameters for filtering
    const searchParams = req.nextUrl.searchParams;
    const merchandiserFilter = searchParams.get('merchandiser');
    const managerFilter = searchParams.get('manager');
    const admin_id = searchParams.get('admin_id');
    
    if (!admin_id) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
      );
    }
    
    const userId = admin_id;
    console.log('User ID from session:', userId);
    
    // Get user profile to check role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (profileError || !profile) {
      console.error('Profile error:', profileError);
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
    
    console.log('User role:', profile.role);
    console.log('User admin_id:', profile.admin_id);
    
    // Check if user is admin or manager
    if (profile.role !== 'admin' && profile.role !== 'manager') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Fetch consumer insights data based on role
    let data;
    let error;
    
    if (profile.role === 'admin') {
      // Admin sees all data under their admin_id
      let query = supabase
        .from("consumer_insights")
        .select("*, merchandisers:merchandiser_id (id, fullname)")
        .eq("admin_id", profile.admin_id);
      
      // Apply merchandiser filter if specified
      if (merchandiserFilter && merchandiserFilter !== 'all') {
        query = query.eq("merchandiser_id", merchandiserFilter);
      }
      
      // Apply manager filter if specified
      if (managerFilter && managerFilter !== 'all') {
        const { data: managedMerchandisers } = await supabase
          .from('manager_managed_merchandisers')
          .select('merchandiser_id')
          .eq('manager_id', managerFilter);
        
        if (managedMerchandisers && managedMerchandisers.length > 0) {
          const merchandiserIds = managedMerchandisers.map((mm: any) => mm.merchandiser_id);
          query = query.in("merchandiser_id", merchandiserIds);
        }
      }
      
      const result = await query.order("createdat", { ascending: false });
      data = result.data;
      error = result.error;
    } else {
      // Manager sees data from their assigned merchandisers
      const { data: managedMerchandisers, error: mmError } = await supabase
        .from('manager_managed_merchandisers')
        .select('merchandiser_id')
        .eq('manager_id', profile.id);
      
      if (mmError) {
        console.error('Error fetching managed merchandisers:', mmError);
        return NextResponse.json({ error: 'Failed to fetch managed merchandisers' }, { status: 500 });
      }
      
      if (managedMerchandisers && managedMerchandisers.length > 0) {
        const merchandiserIds = managedMerchandisers.map((mm: any) => mm.merchandiser_id);
        
        let query = supabase
          .from("consumer_insights")
          .select("*, merchandisers:merchandiser_id (id, fullname)")
          .eq("admin_id", profile.admin_id) // Use the manager's admin_id
          .in("merchandiser_id", merchandiserIds);
        
        // Apply additional merchandiser filter if specified
        if (merchandiserFilter && merchandiserFilter !== 'all') {
          query = query.eq("merchandiser_id", merchandiserFilter);
        }
        
        const result = await query.order("createdat", { ascending: false });
        data = result.data;
        error = result.error;
      } else {
        data = [];
        error = null;
      }
    }
    
    if (error) {
      console.error("Error fetching consumer insights:", error);
      return NextResponse.json(
        { error: "Failed to fetch consumer insights" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in consumer insights API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 