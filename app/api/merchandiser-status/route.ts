import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Get merchandiser status
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const merchandiserId = searchParams.get("merchandiser_id");
    
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
      );
    }
    
    let query = supabase
      .from("merchandiser_status")
      .select("*")
      .eq("admin_id", adminId);
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
      const { data: singleData, error: singleError } = await query.single();
      
      if (singleError) {
        console.error("Error fetching single merchandiser status:", singleError);
        return NextResponse.json(
          { error: "Failed to fetch merchandiser status" },
          { status: 500 }
        );
      }
      
      return NextResponse.json({ data: singleData });
    } else {
      query = query.order("updatedat", { ascending: false });
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching merchandiser status:", error);
      return NextResponse.json(
        { error: "Failed to fetch merchandiser status" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in merchandiser status API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Update or create merchandiser status
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.merchandiser_id) {
      return NextResponse.json(
        { error: "merchandiser_id is required" },
        { status: 400 }
      );
    }
    
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
      );
    }
    
    // Check if status entry already exists
    const { data: existingStatus, error: fetchError } = await supabase
      .from("merchandiser_status")
      .select("*")
      .eq("merchandiser_id", data.merchandiser_id)
      .eq("admin_id", adminId)
      .single();
    
    if (fetchError && fetchError.code !== "PGRST116") { // PGRST116 is "no rows returned"
      console.error("Error checking existing status:", fetchError);
      return NextResponse.json(
        { error: "Failed to check existing status" },
        { status: 500 }
      );
    }
    
    let result;
    
    // Status payload with all possible fields
    const statusPayload = {
      merchandiser_id: data.merchandiser_id,
      is_active: data.is_active !== undefined ? data.is_active : true,
      first_login_date: data.first_login_date,
      stores_assigned_date: data.stores_assigned_date,
      current_session_id: data.current_session_id,
      last_location_latitude: data.last_location_latitude,
      last_location_longitude: data.last_location_longitude,
      last_location_timestamp: data.last_location_timestamp,
      admin_id: adminId,
    };
    
    if (existingStatus) {
      // Update existing entry
      const { data: updatedData, error: updateError } = await supabase
        .from("merchandiser_status")
        .update(statusPayload)
        .eq("id", existingStatus.id)
        .select()
        .single();
      
      if (updateError) {
        console.error("Error updating merchandiser status:", updateError);
        return NextResponse.json(
          { error: "Failed to update merchandiser status" },
          { status: 500 }
        );
      }
      
      result = updatedData;
    } else {
      // Create new entry
      const { data: newData, error: insertError } = await supabase
        .from("merchandiser_status")
        .insert(statusPayload)
        .select()
        .single();
      
      if (insertError) {
        console.error("Error creating merchandiser status:", insertError);
        return NextResponse.json(
          { error: "Failed to create merchandiser status" },
          { status: 500 }
        );
      }
      
      result = newData;
    }
    
    return NextResponse.json({ data: result });
  } catch (error) {
    console.error("Error in merchandiser status API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 