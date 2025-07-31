import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";

// Get expense categories
export async function GET(req: NextRequest) {
  try {
    // Add admin_id from the session
    const { data: sessionData } = await supabase.auth.getSession();
    const adminId = sessionData.session?.user?.id;
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    
    const { data, error } = await supabase
      .from("expense_categories")
      .select("*")
      .eq("admin_id", adminId)
      .order("name");
    
    if (error) {
      console.error("Error fetching expense categories:", error);
      return NextResponse.json(
        { error: "Failed to fetch expense categories" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in expense categories API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Create expense category
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.name) {
      return NextResponse.json(
        { error: "Name is required" },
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
    
    // Insert expense category
    const { data: category, error } = await supabase
      .from("expense_categories")
      .insert({
        name: data.name,
        description: data.description || null,
        is_active: data.is_active !== undefined ? data.is_active : true,
        admin_id: adminId
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating expense category:", error);
      return NextResponse.json(
        { error: "Failed to create expense category" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: category });
  } catch (error) {
    console.error("Error in expense categories API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Update expense category
export async function PATCH(req: NextRequest) {
  try {
    const data = await req.json();
    
    if (!data.id) {
      return NextResponse.json(
        { error: "Category ID is required" },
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
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.is_active !== undefined) updateData.is_active = data.is_active;
    
    // Update expense category
    const { data: category, error } = await supabase
      .from("expense_categories")
      .update(updateData)
      .eq("id", data.id)
      .eq("admin_id", adminId)
      .select()
      .single();
    
    if (error) {
      console.error("Error updating expense category:", error);
      return NextResponse.json(
        { error: "Failed to update expense category" },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ data: category });
  } catch (error) {
    console.error("Error in expense categories API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 