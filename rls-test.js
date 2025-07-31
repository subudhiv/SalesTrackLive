// Script to test Supabase RLS policies
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Function to read .env.local file
function readEnvFile() {
  try {
    const envPath = path.resolve(process.cwd(), '.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');
    
    // Parse .env file content into key-value pairs
    const envValues = {};
    envContent.split('\n').forEach(line => {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^['"](.*)['"]$/, '$1'); // Remove quotes if present
        envValues[key] = value;
      }
    });
    
    return envValues;
  } catch (error) {
    console.error('Error reading .env.local file:', error.message);
    return {};
  }
}

// Get environment variables
const envVars = readEnvFile();
const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('Supabase URL defined:', !!supabaseUrl);
console.log('Supabase Key defined:', !!supabaseKey);

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  try {
    // First, try to get the RLS policies for the profiles table
    console.log('\nAttempting to check RLS policies...');
    
    const { data: policiesData, error: policiesError } = await supabase
      .rpc('get_policies', { table_name: 'profiles' });
    
    if (policiesError) {
      console.log('Could not get policies:', policiesError.message);
    } else {
      console.log('Policies:', policiesData);
    }
    
    // Try getting the current auth context
    console.log('\nChecking auth context...');
    const { data: authData, error: authError } = await supabase.auth.getSession();
    
    console.log('Auth session:', authData?.session ? 'Active' : 'None');
    console.log('Auth error:', authError?.message || 'None');
    
    // Try to get a row from profiles to see its structure
    console.log('\nAttempting to get a profile...');
    const { data: sampleProfile, error: sampleError } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (sampleError) {
      console.log('Error getting profile:', sampleError.message);
    } else if (sampleProfile && sampleProfile.length > 0) {
      console.log('Sample profile structure:');
      console.log(sampleProfile[0]);
    } else {
      console.log('No profiles found in database');
    }
    
    // Try signing up (which might be required for RLS)
    const uuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    
    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = 'Password123!';
    
    console.log('\nAttempting to sign up for testing...');
    const { data: signupData, error: signupError } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
    });
    
    console.log('Signup result:', signupError ? 'Error' : 'Success');
    if (signupError) {
      console.log('Signup error:', signupError.message);
    } else {
      console.log('Signup data:', signupData?.user?.id ? 'User created' : 'No user created');
      
      // Try inserting with the user logged in
      console.log('\nAttempting insert WITH authentication...');
      
      // Create a test profile with UUID
      const testId = uuid();
      const testProfile = {
        id: testId,
        fullname: 'Test User',
        email: testEmail,
        role: 'merchandiser',
        createdat: new Date().toISOString(),
        updatedat: new Date().toISOString()
      };
      
      const { data: insertData, error: insertError } = await supabase
        .from('profiles')
        .insert(testProfile)
        .select();
      
      console.log('Insert result:', insertError ? 'Error' : 'Success');
      if (insertError) {
        console.log('Insert error:', insertError.message);
      } else {
        console.log('Insert data:', insertData);
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

main(); 