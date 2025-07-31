const { createClient } = require('@supabase/supabase-js');

// Initialize the Supabase client with your project credentials
const supabaseUrl = 'https://chvfkbltgjpqkqqvqjjn.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNodmZrYmx0Z2pwcWtxcXZxampuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDcyOTMwOTksImV4cCI6MjA2Mjg2OTA5OX0.uNO4eHPk8NGrNy2L9Lt3AbKZTMqdaB5JDqGory1_FVA';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabase() {
  try {
    console.log('Checking Supabase database...');
    
    // List available tables
    console.log('Checking for products table...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*');
    
    if (productsError) {
      console.error('Error fetching products:', productsError);
    } else {
      console.log('Products found:', products.length);
      console.log('Products data:', JSON.stringify(products, null, 2));
    }
    
    // Check for other potential product table names
    console.log('Checking for product table (singular)...');
    const { data: product, error: productError } = await supabase
      .from('product')
      .select('*');
    
    if (!productError) {
      console.log('Product table found:', product.length);
    }
    
    // Check table information
    console.log('Checking schema information...');
    const { data: tables, error: tablesError } = await supabase
      .rpc('get_tables');
    
    if (tablesError) {
      console.error('Error fetching tables:', tablesError);
    } else {
      console.log('Tables:', tables);
    }
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

checkDatabase(); 