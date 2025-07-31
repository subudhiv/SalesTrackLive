import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// GET handler to fetch all announcement reads
export async function GET(request: NextRequest) {
  try {
    console.log('GET /api/announcement-reads - Fetching announcement reads');
    
    // Get the query parameters
    const searchParams = request.nextUrl.searchParams;
    const adminId = searchParams.get("admin_id");
    const announcementId = searchParams.get("announcement_id");
    const userId = searchParams.get("user_id");
    
    // Build query
    let query = adminClient
      .from('announcement_reads')
      .select(`
        *,
        announcements!inner (id, title, message, admin_id),
        profiles:user_id (id, fullname, email)
      `);
    
    // Apply filters if provided
    if (adminId) {
      query = query.eq('announcements.admin_id', adminId);
    }
    
    if (announcementId) {
      query = query.eq('announcement_id', announcementId);
    }
    
    if (userId) {
      query = query.eq('user_id', userId);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching announcement reads:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error in announcement reads API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST handler to create a new announcement read record
export async function POST(request: NextRequest) {
  try {
    console.log('POST /api/announcement-reads - Marking announcement as read');
    
    // Parse request body
    const { announcement_id, user_id } = await request.json();
    
    if (!announcement_id || !user_id) {
      return NextResponse.json(
        { error: "Both announcement_id and user_id are required" },
        { status: 400 }
      );
    }
    
    // Check if announcement exists
    const { data: announcement, error: announcementError } = await adminClient
      .from('announcements')
      .select('id, admin_id')
      .eq('id', announcement_id)
      .single();
    
    if (announcementError) {
      console.error('Error finding announcement:', announcementError);
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }
    
    // Check if already read
    const { data: existingRead } = await adminClient
      .from('announcement_reads')
      .select('id')
      .eq('announcement_id', announcement_id)
      .eq('user_id', user_id)
      .maybeSingle();
    
    if (existingRead) {
      // Already read, return existing record
      console.log(`Announcement ${announcement_id} already marked as read by user ${user_id}`);
      return NextResponse.json({ 
        data: existingRead,
        message: "Already marked as read"
      });
    }
    
    // Create read record
    const now = new Date().toISOString();
    const readData = {
      announcement_id,
      user_id,
      read_at: now,
      admin_id: announcement.admin_id
    };
    
    const { data, error } = await adminClient
      .from('announcement_reads')
      .insert(readData)
      .select()
      .single();
    
    if (error) {
      console.error('Error marking announcement as read:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    console.log(`Announcement ${announcement_id} marked as read by user ${user_id}`);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error("Error in announcement reads API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 