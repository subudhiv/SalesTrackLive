import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

// Get merchandiser attendance records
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
      .from("merchandiser_attendance")
      .select(`
        *,
        merchandisers:merchandiser_id (id, fullname, email)
      `)
      .eq("admin_id", adminId)
      .order("login_date", { ascending: false });
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
    }
    
    if (startDate) {
      query = query.gte("login_date", startDate);
    }
    
    if (endDate) {
      query = query.lte("login_date", endDate);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching merchandiser attendance:", error);
      return NextResponse.json(
        { error: "Failed to fetch merchandiser attendance" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in merchandiser attendance API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create attendance record
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // Required fields validation
    const requiredFields = ["merchandiser_id", "login_date", "login_time"];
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
    
    // Check if attendance record for this date already exists
    const { data: existingRecord, error: fetchError } = await supabase
      .from("merchandiser_attendance")
      .select("*")
      .eq("merchandiser_id", data.merchandiser_id)
      .eq("login_date", data.login_date)
      .eq("admin_id", adminId)
      .maybeSingle();
    
    if (fetchError && fetchError.code !== "PGRST116") { // PGRST116 is "no rows returned"
      console.error("Error checking existing attendance record:", fetchError);
      return NextResponse.json(
        { error: "Failed to check existing attendance record" },
        { status: 500 }
      );
    }
    
    let result;
    
    if (existingRecord) {
      // Update existing record
      const { data: updatedRecord, error: updateError } = await supabase
        .from("merchandiser_attendance")
        .update({
          login_time: data.login_time,
          logout_time: data.logout_time || null,
          total_hours: data.total_hours || null,
          total_distance_km: data.total_distance_km || null,
          stores_visited: data.stores_visited || null,
          status: data.status || "active",
          notes: data.notes || null,
          admin_id: adminId
        })
        .eq("id", existingRecord.id)
        .select()
        .single();
      
      if (updateError) {
        console.error("Error updating attendance record:", updateError);
        return NextResponse.json(
          { error: "Failed to update attendance record" },
          { status: 500 }
        );
      }
      
      result = updatedRecord;
    } else {
      // Create new record
      const { data: newRecord, error: insertError } = await supabase
        .from("merchandiser_attendance")
        .insert({
          merchandiser_id: data.merchandiser_id,
          login_date: data.login_date,
          login_time: data.login_time,
          logout_time: data.logout_time || null,
          total_hours: data.total_hours || null,
          total_distance_km: data.total_distance_km || null,
          stores_visited: data.stores_visited || null,
          status: data.status || "active",
          notes: data.notes || null,
          admin_id: adminId
        })
        .select()
        .single();
      
      if (insertError) {
        console.error("Error creating attendance record:", insertError);
        return NextResponse.json(
          { error: "Failed to create attendance record" },
          { status: 500 }
        );
      }
      
      result = newRecord;
    }
    
    return NextResponse.json({ data: result });
  } catch (error) {
    console.error("Error in merchandiser attendance API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Update attendance record (for marking logout)
export async function PATCH(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.id) {
      return NextResponse.json(
        { error: "Attendance record ID is required" },
        { status: 400 }
      );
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
    
    // Update fields
    const updateData: any = {};
    if (data.logout_time !== undefined) updateData.logout_time = data.logout_time;
    if (data.total_hours !== undefined) updateData.total_hours = data.total_hours;
    if (data.total_distance_km !== undefined) updateData.total_distance_km = data.total_distance_km;
    if (data.stores_visited !== undefined) updateData.stores_visited = data.stores_visited;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;
    
    // Update attendance record
    const { data: attendanceRecord, error } = await supabase
      .from("merchandiser_attendance")
      .update(updateData)
      .eq("id", data.id)
      .eq("admin_id", adminId)
      .select()
      .single();
    
    if (error) {
      console.error("Error updating attendance record:", error);
      return NextResponse.json(
        { error: "Failed to update attendance record" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: attendanceRecord });
  } catch (error) {
    console.error("Error in merchandiser attendance API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 