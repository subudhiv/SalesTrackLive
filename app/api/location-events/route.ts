import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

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
    
    // Add admin_id from the session
    const { data: sessionData } = await supabase.auth.getSession();
    const adminId = sessionData.session?.user?.id;
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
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
    
    // Add admin_id from the session
    const { data: sessionData } = await supabase.auth.getSession();
    const adminId = sessionData.session?.user?.id;
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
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