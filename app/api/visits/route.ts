import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Initialize Supabase clients with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const merchandiserId = searchParams.get('merchandiserId');
    
    console.log(`GET /api/visits - Fetching visits${merchandiserId ? ` for merchandiser ${merchandiserId}` : ''}`);
    
    // Start building the query
    let query = adminClient
      .from('visits')
      .select(`
        *,
        stores:storeid (
          id,
          name,
          address,
          city,
          state
        )
      `)
      .order('visitdate', { ascending: false });
    
    // Add filter for merchandiser if provided
    if (merchandiserId) {
      query = query.eq('merchandiserid', merchandiserId);
    }
    
    // Execute the query
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching visits:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    console.log(`Successfully fetched ${data.length} visits`);
    
    // Return the visits
    return NextResponse.json(data);
  } catch (error) {
    console.error("Exception during visits retrieval:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { merchandiserid, storeid, visitdate, status, notes } = body;
    
    if (!merchandiserid || !storeid || !visitdate) {
      return NextResponse.json(
        { error: "Missing required fields: merchandiserid, storeid, and visitdate are required" },
        { status: 400 }
      );
    }
    
    console.log(`POST /api/visits - Creating visit for store ${storeid} by merchandiser ${merchandiserid}`);
    
    // Create the visit
    const { data: visitData, error: visitError } = await adminClient
      .from('visits')
      .insert([
        {
          merchandiserid,
          storeid,
          visitdate,
          status: status || 'pending',
          notes
        }
      ])
      .select()
      .single();
    
    if (visitError) {
      console.error("Error creating visit:", visitError);
      return NextResponse.json({ error: visitError.message }, { status: 500 });
    }
    
    console.log(`Successfully created visit with ID ${visitData.id}`);
    
    // Return the created visit
    return NextResponse.json(visitData);
  } catch (error) {
    console.error("Exception during visit creation:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
} 