import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// GET handler to fetch all products
export async function GET(request: Request) {
  try {
    console.log('GET /api/products - Fetching all products');
    
    const { data, error } = await adminClient
      .from('products')
      .select('*');
    
    if (error) {
      console.error('Error fetching products:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Exception during products retrieval:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

// POST handler to create a new product
export async function POST(request: Request) {
  try {
    console.log('POST /api/products - Creating new product');
    
    // Parse request body
    const productData = await request.json();
    
    // Add timestamp fields
    const now = new Date().toISOString();
    const productWithTimestamps = {
      ...productData,
      createdat: now,
      updatedat: now
    };
    
    console.log('Product data to be inserted:', productWithTimestamps);
    
    // Insert the new product
    const { data, error } = await adminClient
      .from('products')
      .insert(productWithTimestamps)
      .select()
      .single();
    
    if (error) {
      console.error('Error creating product:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    console.log(`Product created successfully: ${data.name} (${data.id})`);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Exception during product creation:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
} 