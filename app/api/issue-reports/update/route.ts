import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// PATCH handler to update an issue report
export async function PATCH(request: NextRequest) {
  try {
    console.log('PATCH /api/issue-reports/update - Updating issue status');
    
    // Get the query parameters
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get("id");
    
    if (!id) {
      return NextResponse.json({ error: "Issue ID is required" }, { status: 400 });
    }
    
    // Parse request body
    const { status, resolved_by, resolution_notes } = await request.json();
    
    if (!status) {
      return NextResponse.json(
        { error: "Status is required" },
        { status: 400 }
      );
    }
    
    // Check if issue exists
    const { data: issue, error: issueError } = await adminClient
      .from('issue_reports')
      .select('id, admin_id')
      .eq('id', id)
      .single();
    
    if (issueError || !issue) {
      console.error('Error finding issue:', issueError);
      return NextResponse.json(
        { error: "Issue not found" },
        { status: 404 }
      );
    }
    
    // Update the issue status
    const now = new Date().toISOString();
    const updateData: any = {
      status,
      updatedat: now
    };
    
    // Add resolution fields if resolved
    if (status === 'resolved') {
      updateData.resolved_by = resolved_by;
      updateData.resolved_at = now;
      updateData.resolution_notes = resolution_notes || '';
    }
    
    const { data: updatedIssue, error: updateError } = await adminClient
      .from('issue_reports')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (updateError) {
      console.error('Error updating issue status:', updateError);
      return NextResponse.json(
        { error: "Failed to update issue status" },
        { status: 500 }
      );
    }
    
    console.log(`Issue ${id} updated to ${status}`);
    
    return NextResponse.json({
      issue: updatedIssue
    }, { status: 200 });
    
  } catch (error) {
    console.error("Error in issue update API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 