const { createClient } = require('@supabase/supabase-js');

// Initialize the Supabase client with your project credentials
const supabaseUrl = 'https://chvfkbltgjpqkqqvqjjn.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNodmZrYmx0Z2pwcWtxcXZxampuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDcyOTMwOTksImV4cCI6MjA2Mjg2OTA5OX0.uNO4eHPk8NGrNy2L9Lt3AbKZTMqdaB5JDqGory1_FVA';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAndFixProducts() {
  try {
    console.log('Checking Supabase products and RLS policies...');
    
    // First, check if products exist but are being blocked by RLS
    console.log('Checking products table with existing credentials:');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*');
    
    if (productsError) {
      console.error('Error fetching products:', productsError);
    } else {
      console.log('Products found:', products.length);
      if (products.length === 0) {
        console.log('No products returned - this is likely a Row Level Security (RLS) issue');
        
        // Insert sample products to see if that works
        const testProduct = {
          name: 'Test Product',
          description: 'Test product to check insert capabilities',
          price: 99.99,
          is_active: true
        };
        
        console.log('Trying to insert a test product...');
        const { data: insertResult, error: insertError } = await supabase
          .from('products')
          .insert(testProduct)
          .select();
        
        if (insertError) {
          console.error('Error inserting test product:', insertError);
          console.log('This suggests either an RLS policy is blocking inserts, or the table structure doesn\'t match');
        } else {
          console.log('Test product inserted successfully:', insertResult);
          console.log('This means you can insert products, but possibly can\'t read them due to RLS');
        }
      } else {
        console.log('Products data:', JSON.stringify(products, null, 2));
      }
    }
    
    // Add Supabase RLS policy fix guidance
    console.log('\nTo fix RLS issues in Supabase:');
    console.log('1. Go to Authentication > Policies in your Supabase Dashboard');
    console.log('2. Check if there are restrictive policies on the products table');
    console.log('3. Add a policy that allows reading all rows:');
    console.log('   Policy name: "Enable read access for all users"');
    console.log('   Policy definition: true');
    console.log('   Policy command: SELECT');
    console.log('4. You can also add policies for INSERT, UPDATE, and DELETE as needed');
    console.log('\nAlternatively, you can temporarily disable RLS for the products table:');
    console.log('1. Go to Database > Tables > products');
    console.log('2. Click on "RLS" toggle to disable it (not recommended for production)');
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

checkAndFixProducts(); 