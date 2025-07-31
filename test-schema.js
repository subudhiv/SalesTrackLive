// Script to check Supabase schema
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

console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Key defined:', !!supabaseKey);

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  try {
    // Try a raw select query to see the error
    console.log('Attempting raw query on profiles table...');
    
    const { data, error } = await supabase.from('profiles').select('*');
    
    if (error) {
      console.error('Error:', error);
    } else {
      console.log('Success! Found', data.length, 'profiles');
      
      if (data && data.length > 0) {
        console.log('First profile column names:');
        console.log(Object.keys(data[0]));
      } else {
        console.log('No profiles found');
      }
    }
    
    // Try queries with different column naming conventions to see what works
    console.log('\nTrying different naming conventions query:');
    
    // Try snake_case
    const snakeQuery = await supabase
      .from('profiles')
      .select('full_name, createdat')
      .limit(1);
      
    console.log('Snake case query result:', {
      success: !snakeQuery.error,
      error: snakeQuery.error?.message,
    });
    
    // Try camelCase
    const camelQuery = await supabase
      .from('profiles')
      .select('fullName, createdAt')
      .limit(1);
      
    console.log('Camel case query result:', {
      success: !camelQuery.error,
      error: camelQuery.error?.message,
    });
    
    // Try column names without quotes
    const quotesQuery = await supabase
      .from('profiles')
      .select('fullname, createdat')
      .limit(1);
      
    console.log('No quotes query result:', {
      success: !quotesQuery.error,
      error: quotesQuery.error?.message,
    });
    
  } catch (error) {
    console.error('Exception:', error);
  }
}

main(); 