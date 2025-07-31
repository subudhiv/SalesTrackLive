import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// POST handler to create a leave approval record
export async function POST(request: NextRequest) {
  try {
    console.log('POST /api/leave-approvals - Processing leave approval/rejection');
    
    // Parse request body
    const { leave_request_id, approver_id, status, comments } = await request.json();
    
    if (!leave_request_id || !approver_id || !status) {
      return NextResponse.json(
        { error: "leave_request_id, approver_id, and status are required" },
        { status: 400 }
      );
    }
    
    // Check if leave request exists
    const { data: leaveRequest, error: leaveRequestError } = await adminClient
      .from('leave_requests')
      .select('id, admin_id, status')
      .eq('id', leave_request_id)
      .single();
    
    if (leaveRequestError || !leaveRequest) {
      console.error('Error finding leave request:', leaveRequestError);
      return NextResponse.json(
        { error: "Leave request not found" },
        { status: 404 }
      );
    }
    
    // Start a transaction to update both tables
    const now = new Date().toISOString();
    
    // 1. Create approval record
    const approvalData = {
      leave_request_id,
      approver_id,
      status,
      comments: comments || '',
      approved_at: now,
      createdat: now,
      admin_id: leaveRequest.admin_id
    };
    
    const { data: approval, error: approvalError } = await adminClient
      .from('leave_approvals')
      .insert(approvalData)
      .select()
      .single();
      
    if (approvalError) {
      console.error('Error creating leave approval:', approvalError);
      return NextResponse.json(
        { error: "Failed to create leave approval" },
        { status: 500 }
      );
    }
    
    // 2. Update leave request status
    const { data: updatedLeaveRequest, error: updateError } = await adminClient
      .from('leave_requests')
      .update({
        status: status, // 'approved' or 'rejected'
        updatedat: now
      })
      .eq('id', leave_request_id)
      .select()
      .single();
      
    if (updateError) {
      console.error('Error updating leave request status:', updateError);
      return NextResponse.json(
        { error: "Failed to update leave request status" },
        { status: 500 }
      );
    }
    
    console.log(`Leave request ${leave_request_id} ${status} by ${approver_id}`);
    
    return NextResponse.json({
      approval,
      leaveRequest: updatedLeaveRequest
    }, { status: 200 });
    
  } catch (error) {
    console.error("Error in leave approval API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 