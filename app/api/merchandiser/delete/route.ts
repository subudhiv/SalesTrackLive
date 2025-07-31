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
    const { merchandiserId } = await request.json();
    
    if (!merchandiserId) {
      return NextResponse.json({ error: 'Merchandiser ID is required' }, { status: 400 });
    }
    
    console.log("Deleting merchandiser with ID:", merchandiserId);
    
    // Delete the merchandiser's profile from the database
    const { error } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('id', merchandiserId);
    
    if (error) {
      console.error("Error deleting merchandiser:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, message: 'Merchandiser deleted successfully' });
  } catch (error: any) {
    console.error('Server error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 