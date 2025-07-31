import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

// Get merchandiser sessions
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const merchandiserId = searchParams.get("merchandiser_id");
    const status = searchParams.get("status");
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
      .from("merchandiser_sessions")
      .select(`
        *,
        merchandisers:merchandiser_id (id, fullname, email)
      `)
      .eq("admin_id", adminId)
      .order("login_time", { ascending: false });
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
    }
    
    if (status) {
      query = query.eq("status", status);
    }
    
    if (startDate) {
      query = query.gte("login_time", startDate);
    }
    
    if (endDate) {
      query = query.lte("login_time", endDate);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching merchandiser sessions:", error);
      return NextResponse.json(
        { error: "Failed to fetch merchandiser sessions" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in merchandiser sessions API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create session
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // Required fields validation
    if (!data.merchandiser_id) {
      return NextResponse.json(
        { error: "merchandiser_id is required" },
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
    
    // Check for active session
    const { data: activeSession, error: fetchError } = await supabase
      .from("merchandiser_sessions")
      .select("*")
      .eq("merchandiser_id", data.merchandiser_id)
      .is("logout_time", null)
      .eq("admin_id", adminId)
      .maybeSingle();
    
    if (fetchError && fetchError.code !== "PGRST116") { // PGRST116 is "no rows returned"
      console.error("Error checking active session:", fetchError);
      return NextResponse.json(
        { error: "Failed to check active session" },
        { status: 500 }
      );
    }
    
    if (activeSession) {
      // Already has an active session, update merchandiser status
      const { error: statusError } = await supabase
        .from("merchandiser_status")
        .update({ 
          current_session_id: activeSession.id,
          is_active: true
        })
        .eq("merchandiser_id", data.merchandiser_id)
        .eq("admin_id", adminId);
      
      if (statusError) {
        console.error("Error updating merchandiser status:", statusError);
      }
      
      return NextResponse.json({
        data: activeSession,
        message: "Merchandiser already has an active session"
      });
    }
    
    // Insert session
    const { data: newSession, error } = await supabase
      .from("merchandiser_sessions")
      .insert({
        merchandiser_id: data.merchandiser_id,
        login_time: new Date().toISOString(),
        status: "active",
        admin_id: adminId
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating session:", error);
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 }
      );
    }
    
    // Update merchandiser status
    const { error: statusError } = await supabase
      .from("merchandiser_status")
      .update({ 
        current_session_id: newSession.id,
        is_active: true
      })
      .eq("merchandiser_id", data.merchandiser_id)
      .eq("admin_id", adminId);
    
    if (statusError) {
      console.error("Error updating merchandiser status:", statusError);
      // Don't fail the request if updating status fails
    }
    
    return NextResponse.json({ data: newSession });
  } catch (error) {
    console.error("Error in merchandiser sessions API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// End session (logout)
export async function PATCH(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.id && !data.merchandiser_id) {
      return NextResponse.json(
        { error: "Either session ID or merchandiser_id is required" },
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
    
    let sessionToUpdate;
    
    if (data.id) {
      // Get session by ID
      const { data: existingSession, error: fetchError } = await supabase
        .from("merchandiser_sessions")
        .select("*")
        .eq("id", data.id)
        .eq("admin_id", adminId)
        .single();
      
      if (fetchError) {
        console.error("Error fetching session by ID:", fetchError);
        return NextResponse.json(
          { error: "Failed to fetch session" },
          { status: 500 }
        );
      }
      
      sessionToUpdate = existingSession;
    } else {
      // Get active session by merchandiser_id
      const { data: activeSession, error: fetchError } = await supabase
        .from("merchandiser_sessions")
        .select("*")
        .eq("merchandiser_id", data.merchandiser_id)
        .is("logout_time", null)
        .eq("admin_id", adminId)
        .single();
      
      if (fetchError) {
        console.error("Error fetching active session:", fetchError);
        return NextResponse.json(
          { error: "No active session found for this merchandiser" },
          { status: 404 }
        );
      }
      
      sessionToUpdate = activeSession;
    }
    
    if (!sessionToUpdate) {
      return NextResponse.json(
        { error: "No session found to update" },
        { status: 404 }
      );
    }
    
    // Calculate duration
    const loginTime = new Date(sessionToUpdate.login_time);
    const logoutTime = new Date();
    const durationMs = logoutTime.getTime() - loginTime.getTime();
    const durationMinutes = Math.round(durationMs / (1000 * 60));
    
    // Update session
    const { data: updatedSession, error } = await supabase
      .from("merchandiser_sessions")
      .update({
        logout_time: logoutTime.toISOString(),
        total_distance_km: data.total_distance_km || null,
        stores_visited: data.stores_visited || null,
        session_duration_min: durationMinutes,
        data_usage_mb: data.data_usage_mb || null,
        status: "completed"
      })
      .eq("id", sessionToUpdate.id)
      .eq("admin_id", adminId)
      .select()
      .single();
    
    if (error) {
      console.error("Error updating session:", error);
      return NextResponse.json(
        { error: "Failed to update session" },
        { status: 500 }
      );
    }
    
    // Update merchandiser status
    const { error: statusError } = await supabase
      .from("merchandiser_status")
      .update({ 
        current_session_id: null,
        is_active: false,
        last_location_timestamp: new Date().toISOString()
      })
      .eq("merchandiser_id", sessionToUpdate.merchandiser_id)
      .eq("admin_id", adminId);
    
    if (statusError) {
      console.error("Error updating merchandiser status:", statusError);
      // Don't fail the request if updating status fails
    }
    
    return NextResponse.json({ data: updatedSession });
  } catch (error) {
    console.error("Error in merchandiser sessions API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 