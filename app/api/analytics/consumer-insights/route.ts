import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(req: NextRequest) {
  try {
    console.log('GET /api/analytics/consumer-insights - Fetching consumer insights data');
    
    // Get the query parameters
    const searchParams = req.nextUrl.searchParams;
    const adminId = searchParams.get("admin_id");
    
    let query = adminClient
      .from("consumer_insights")
      .select("*, merchandisers:merchandiser_id (id, fullname)")
      .order("createdat", { ascending: false });
    
    // Apply admin_id filter if provided
    if (adminId) {
      query = query.eq("admin_id", adminId);
    }
    
    const { data, error } = await query;
    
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