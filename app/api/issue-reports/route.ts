import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

// Get issue reports
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const merchandiserId = searchParams.get("merchandiser_id");
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const priority = searchParams.get("priority");
    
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
      .from("issue_reports")
      .select(`
        *,
        merchandisers:merchandiser_id (id, fullname, email),
        resolvers:resolved_by (id, fullname, email)
      `)
      .eq("admin_id", adminId)
      .order("createdat", { ascending: false });
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
    }
    
    if (status) {
      query = query.eq("status", status);
    }
    
    if (category) {
      query = query.eq("category", category);
    }
    
    if (priority) {
      query = query.eq("priority", priority);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching issue reports:", error);
      return NextResponse.json(
        { error: "Failed to fetch issue reports" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in issue reports API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create issue report
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // Required fields validation
    const requiredFields = ["merchandiser_id", "title", "description"];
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
    
    // Insert issue report
    const { data: issueReport, error } = await supabase
      .from("issue_reports")
      .insert({
        merchandiser_id: data.merchandiser_id,
        title: data.title,
        description: data.description,
        category: data.category || null,
        priority: data.priority || "medium",
        status: data.status || "open",
        attachments: data.attachments || null,
        admin_id: adminId
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating issue report:", error);
      return NextResponse.json(
        { error: "Failed to create issue report" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: issueReport });
  } catch (error) {
    console.error("Error in issue reports API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Update issue report
export async function PATCH(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.id) {
      return NextResponse.json(
        { error: "Issue report ID is required" },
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
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.status !== undefined) updateData.status = data.status;
    
    // If status is changing to resolved, add resolver info
    if (data.status === "resolved" && data.resolved_by) {
      updateData.resolved_by = data.resolved_by;
      updateData.resolved_at = new Date().toISOString();
      updateData.resolution_notes = data.resolution_notes || null;
    }
    
    if (data.attachments !== undefined) updateData.attachments = data.attachments;
    
    // Update issue report
    const { data: issueReport, error } = await supabase
      .from("issue_reports")
      .update(updateData)
      .eq("id", data.id)
      .eq("admin_id", adminId)
      .select()
      .single();
    
    if (error) {
      console.error("Error updating issue report:", error);
      return NextResponse.json(
        { error: "Failed to update issue report" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: issueReport });
  } catch (error) {
    console.error("Error in issue reports API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 