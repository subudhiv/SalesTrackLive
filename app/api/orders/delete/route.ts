import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

export async function DELETE(request: Request) {
  try {
    const { orderId } = await request.json();
    
    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
    }
    
    console.log("Deleting order with ID:", orderId);
    
    // First, delete any order items associated with this order
    const { error: itemsError } = await supabaseAdmin
      .from('order_items')
      .delete()
      .eq('orderid', orderId);
    
    if (itemsError) {
      console.error("Error deleting order items:", itemsError);
      return NextResponse.json({ error: itemsError.message }, { status: 500 });
    }
    
    // Then delete the order itself
    const { error } = await supabaseAdmin
      .from('orders')
      .delete()
      .eq('id', orderId);
    
    if (error) {
      console.error("Error deleting order:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, message: 'Order deleted successfully' });
  } catch (error: any) {
    console.error('Server error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 