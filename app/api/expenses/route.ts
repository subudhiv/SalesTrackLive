import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

// Get expenses
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const merchandiserId = searchParams.get("merchandiser_id");
    const categoryId = searchParams.get("category_id");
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
      .from("expenses")
      .select(`
        *,
        profiles:merchandiser_id (id, fullname, email),
        expense_categories:category_id (id, name, description)
      `)
      .eq("admin_id", adminId)
      .order("date", { ascending: false });
    
    if (merchandiserId) {
      query = query.eq("merchandiser_id", merchandiserId);
    }
    
    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }
    
    if (status) {
      query = query.eq("status", status);
    }
    
    if (startDate) {
      query = query.gte("date", startDate);
    }
    
    if (endDate) {
      query = query.lte("date", endDate);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching expenses:", error);
      return NextResponse.json(
        { error: "Failed to fetch expenses" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in expenses API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create expense
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    // Required fields validation
    const requiredFields = ["merchandiser_id", "date", "amount", "description"];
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
    
    // Insert expense
    const { data: expense, error } = await supabase
      .from("expenses")
      .insert({
        merchandiser_id: data.merchandiser_id,
        date: data.date,
        amount: data.amount,
        description: data.description,
        category_id: data.category_id,
        status: data.status || "pending",
        receipts: data.receipts || null,
        notes: data.notes || null,
        custom_reason: data.custom_reason || null,
        admin_id: adminId
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating expense:", error);
      return NextResponse.json(
        { error: "Failed to create expense" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: expense });
  } catch (error) {
    console.error("Error in expenses API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 