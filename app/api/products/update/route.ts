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

export async function POST(request: Request) {
  try {
    const { id, productData } = await request.json();
    
    if (!id || !productData) {
      return NextResponse.json({ error: 'Product ID and data are required' }, { status: 400 });
    }
    
    console.log("Attempting to update product with ID:", id);
    
    // Try a very simple update first - just the name field
    // This is to test if we can update anything at all
    const { data: nameUpdateData, error: nameUpdateError } = await supabaseAdmin
      .from('products')
      .update({ name: productData.name })
      .eq('id', id)
      .select();
    
    if (nameUpdateError) {
      console.error("Name update failed:", nameUpdateError);
      return NextResponse.json({ error: nameUpdateError.message }, { status: 500 });
    }
    
    console.log("Name update succeeded. Now updating all fields.");
    
    // If the name update worked, try updating all other fields separately
    // This way, if any single field causes a trigger issue, we can identify it
    const updates = [
      { field: 'description', value: productData.description },
      { field: 'mrp', value: productData.mrp },
      { field: 'category', value: productData.category },
      { field: 'sku', value: productData.sku },
      { field: 'hsn_code', value: productData.hsn_code },
      { field: 'gst_percentage', value: productData.gst_percentage },
      { field: 'max_discount', value: productData.max_discount },
      { field: 'image', value: productData.image },
      { field: 'is_active', value: productData.is_active }
    ];
    
    for (const update of updates) {
      if (update.value !== undefined) {
        // Use a type assertion to fix the TypeScript error
        const updateData: Record<string, any> = {};
        updateData[update.field] = update.value;
        
        console.log(`Updating field: ${update.field}`);
        
        const { error } = await supabaseAdmin
          .from('products')
          .update(updateData)
          .eq('id', id);
        
        if (error) {
          console.error(`Error updating ${update.field}:`, error);
          // Continue with other fields even if one fails
        }
      }
    }
    
    // Get the final product data
    const { data: finalData, error: finalError } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    
    if (finalError) {
      return NextResponse.json({ error: finalError.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, data: finalData });
  } catch (error: any) {
    console.error('Server error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 