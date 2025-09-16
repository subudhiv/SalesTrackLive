import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Initialize Supabase client with service role to bypass RLS
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminClient = createClient(supabaseUrl, supabaseServiceKey);

// GET handler to fetch a single product by ID
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    console.log(`GET /api/products/${id} - Fetching product`);
    
    const { data, error } = await adminClient
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error(`Error fetching product with ID ${id}:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    if (!data) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    
    console.log(`Successfully fetched product: ${data.name}`);
    
    return NextResponse.json(data);
  } catch (error) {
    console.error("Exception during product retrieval:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

// PUT handler to update a product
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    console.log(`PUT /api/products/${id} - Updating product`);
    
    // Parse request body
    const updates = await request.json();
    
    // Add updated timestamp
    const productWithTimestamp = {
      ...updates,
      updatedat: new Date().toISOString()
    };
    
    // Update the product
    const { data, error } = await adminClient
      .from('products')
      .update(productWithTimestamp)
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error(`Error updating product with ID ${id}:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    if (!data) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    
    console.log(`Product updated successfully: ${data.name} (${data.id})`);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Exception during product update:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

// DELETE handler to delete a product
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    console.log(`DELETE /api/products/${id} - Deleting product`);
    
    // First check if the product exists
    const { data: existingProduct, error: fetchError } = await adminClient
      .from('products')
      .select('name')
      .eq('id', id)
      .single();
    
    if (fetchError) {
      console.error(`Error fetching product with ID ${id}:`, fetchError);
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    
    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    
    // Delete the product
    const { error } = await adminClient
      .from('products')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error(`Error deleting product with ID ${id}:`, error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    console.log(`Product deleted successfully: ${existingProduct.name} (${id})`);
    return NextResponse.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Exception during product deletion:", error);
    let errorMessage = "An unexpected error occurred";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
} 