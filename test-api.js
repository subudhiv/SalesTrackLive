// Test script to verify database connection and API endpoints
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client with service role
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testDatabaseConnection() {
  console.log('Testing database connection...');
  
  try {
    const { data, error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
    
    if (error) {
      throw error;
    }
    
    console.log('✅ Database connection successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}

async function testProfilesTable() {
  console.log('Testing profiles table...');
  
  try {
    // Get a sample profile
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (error) {
      throw error;
    }
    
    if (!profiles || profiles.length === 0) {
      console.log('⚠️ No profiles found in the database');
      return false;
    }
    
    const testProfile = profiles[0];
    console.log(`Found profile: ${testProfile.id} (${testProfile.email})`);
    
    // Test update
    const testUpdate = {
      notes: `Test update at ${new Date().toISOString()}`
    };
    
    const { data: updateResult, error: updateError } = await supabase
      .from('profiles')
      .update(testUpdate)
      .eq('id', testProfile.id)
      .select();
    
    if (updateError) {
      throw new Error(`Update failed: ${updateError.message}`);
    }
    
    if (!updateResult || updateResult.length === 0) {
      throw new Error('Update returned no data');
    }
    
    console.log('✅ Profile update test successful');
    return true;
  } catch (error) {
    console.error('❌ Profile test failed:', error);
    return false;
  }
}

async function runTests() {
  console.log('=== API and Database Test ===');
  
  const dbConnected = await testDatabaseConnection();
  
  if (!dbConnected) {
    console.error('Database connection failed, stopping tests');
    return;
  }
  
  await testProfilesTable();
  
  console.log('=== Tests Complete ===');
}

runTests().catch(console.error); 