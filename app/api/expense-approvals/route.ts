import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// POST handler to create an expense approval record
export async function POST(request: NextRequest) {
  try {
    console.log('POST /api/expense-approvals - Processing expense approval/rejection');
    
    // Parse request body
    const { expense_id, approver_id, status, comments } = await request.json();
    
    if (!expense_id || !approver_id || !status) {
      return NextResponse.json(
        { error: "expense_id, approver_id, and status are required" },
        { status: 400 }
      );
    }
    
    // Check if expense exists
    const { data: expense, error: expenseError } = await adminClient
      .from('expenses')
      .select('id, admin_id, status')
      .eq('id', expense_id)
      .single();
    
    if (expenseError || !expense) {
      console.error('Error finding expense:', expenseError);
      return NextResponse.json(
        { error: "Expense not found" },
        { status: 404 }
      );
    }
    
    // Start a transaction to update both tables
    const now = new Date().toISOString();
    
    // 1. Create approval record
    const approvalData = {
      expense_id,
      approver_id,
      status,
      comments: comments || '',
      approved_at: now,
      createdat: now,
      admin_id: expense.admin_id
    };
    
    const { data: approval, error: approvalError } = await adminClient
      .from('expense_approvals')
      .insert(approvalData)
      .select()
      .single();
      
    if (approvalError) {
      console.error('Error creating expense approval:', approvalError);
      return NextResponse.json(
        { error: "Failed to create expense approval" },
        { status: 500 }
      );
    }
    
    // 2. Update expense status
    const { data: updatedExpense, error: updateError } = await adminClient
      .from('expenses')
      .update({
        status: status, // 'approved' or 'rejected'
        updatedat: now
      })
      .eq('id', expense_id)
      .select()
      .single();
      
    if (updateError) {
      console.error('Error updating expense status:', updateError);
      return NextResponse.json(
        { error: "Failed to update expense status" },
        { status: 500 }
      );
    }
    
    console.log(`Expense ${expense_id} ${status} by ${approver_id}`);
    
    return NextResponse.json({
      approval,
      expense: updatedExpense
    }, { status: 200 });
    
  } catch (error) {
    console.error("Error in expense approval API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 