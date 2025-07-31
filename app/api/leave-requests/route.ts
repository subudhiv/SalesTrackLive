import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

// Get leave requests
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const merchandiserId = searchParams.get("merchandiser_id");
    const status = searchParams.get("status");
    const isEmergency = searchParams.get("is_emergency");
    const startDateFrom = searchParams.get("start_date_from");
    const startDateTo = searchParams.get("start_date_to");
    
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
      .from("leave_requests")
      .select(`
        *,
        merchandisers:merchandiser_id (id, fullname, email)
      `)
      .eq("admin_id", adminId)
      .order("start_date", { ascending: false });
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
    }
    
    if (status) {
      query = query.eq("status", status);
    }
    
    if (isEmergency === "true") {
      query = query.eq("is_emergency", true);
    } else if (isEmergency === "false") {
      query = query.eq("is_emergency", false);
    }
    
    if (startDateFrom) {
      query = query.gte("start_date", startDateFrom);
    }
    
    if (startDateTo) {
      query = query.lte("start_date", startDateTo);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching leave requests:", error);
      return NextResponse.json(
        { error: "Failed to fetch leave requests" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in leave requests API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create leave request
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // Required fields validation
    const requiredFields = ["merchandiser_id", "start_date", "end_date", "reason"];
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
    
    // Insert leave request
    const { data: leaveRequest, error } = await supabase
      .from("leave_requests")
      .insert({
        merchandiser_id: data.merchandiser_id,
        start_date: data.start_date,
        end_date: data.end_date,
        reason: data.reason,
        status: data.status || "pending",
        is_emergency: data.is_emergency || false,
        notes: data.notes || null,
        admin_id: adminId
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating leave request:", error);
      return NextResponse.json(
        { error: "Failed to create leave request" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: leaveRequest });
  } catch (error) {
    console.error("Error in leave requests API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Update leave request
export async function PATCH(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.id) {
      return NextResponse.json(
        { error: "Leave request ID is required" },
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
    if (data.start_date !== undefined) updateData.start_date = data.start_date;
    if (data.end_date !== undefined) updateData.end_date = data.end_date;
    if (data.reason !== undefined) updateData.reason = data.reason;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.is_emergency !== undefined) updateData.is_emergency = data.is_emergency;
    if (data.notes !== undefined) updateData.notes = data.notes;
    
    // Update leave request
    const { data: leaveRequest, error } = await supabase
      .from("leave_requests")
      .update(updateData)
      .eq("id", data.id)
      .eq("admin_id", adminId)
      .select()
      .single();
    
    if (error) {
      console.error("Error updating leave request:", error);
      return NextResponse.json(
        { error: "Failed to update leave request" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: leaveRequest });
  } catch (error) {
    console.error("Error in leave requests API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 