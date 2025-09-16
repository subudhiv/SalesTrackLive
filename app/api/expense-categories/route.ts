import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Get expense categories
export async function GET(req: NextRequest) {
  try {
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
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
    
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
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
    
    // Get admin_id from query parameters
    const adminId = searchParams.get("admin_id");
    
    if (!adminId) {
      return NextResponse.json(
        { error: "Admin ID is required" },
        { status: 400 }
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