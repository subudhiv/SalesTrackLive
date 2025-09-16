import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // Required fields validation
    const requiredFields = ["merchandiser_id", "timestamp", "latitude", "longitude"];
    for (const field of requiredFields) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }
    
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
      );
    }
    
    // Insert location event
    const { data: locationEvent, error } = await supabase
      .from("location_events")
      .insert({
        merchandiser_id: data.merchandiser_id,
        timestamp: data.timestamp,
        latitude: data.latitude,
        longitude: data.longitude,
        accuracy: data.accuracy || null,
        synced: data.synced || false,
        admin_id: adminId
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error inserting location event:", error);
      return NextResponse.json(
        { error: "Failed to create location event" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: locationEvent });
  } catch (error) {
    console.error("Error in location events API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const merchandiserId = searchParams.get("merchandiser_id");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
      );
    }
    
    let query = supabase
      .from("location_events")
      .select("*")
      .eq("admin_id", adminId)
      .order("timestamp", { ascending: false });
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
    }
    
    if (startDate) {
      query = query.gte("timestamp", startDate);
    }
    
    if (endDate) {
      query = query.lte("timestamp", endDate);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching location events:", error);
      return NextResponse.json(
        { error: "Failed to fetch location events" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in location events API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 