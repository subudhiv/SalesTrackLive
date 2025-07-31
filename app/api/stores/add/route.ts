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
    const { storeData } = await request.json();
    
    if (!storeData) {
      return NextResponse.json({ error: 'Store data is required' }, { status: 400 });
    }
    
    console.log("Adding new store:", storeData.name);
    
    // Helper function to normalize select values for database constraints
    const normalizeSelectValue = (value: string | null | undefined, allowedValues: string[]) => {
      if (!value) return null;
      
      const normalizedValue = value.toLowerCase();
      return allowedValues.includes(normalizedValue) ? normalizedValue : null;
    };
    
    // Normalize all select values to match database constraints
    const safeStoreSize = normalizeSelectValue(storeData.storesize, ['small', 'medium', 'large']);
    
    // Define allowed store types
    const allowedStoreTypes = [
      'gt_kirana', 'gt_provision', 'gt_medical', 'gt_stationery', 'gt_panshop', 
      'gt_wholesale', 'gt_bakery', 'gt_fruits', 'gt_mobile',
      'mt_supermarket', 'mt_hypermarket', 'mt_convenience', 'mt_wholesale', 
      'mt_department', 'mt_pharmacy', 'mt_bakery', 'mt_ecommerce',
      // Include legacy values to avoid breaking existing data
      'retail', 'wholesale', 'distributor', 'chain', 'independent'
    ];
    
    // For fields that might have specific formats but not strict case requirements, 
    // Map legacy category values to new format
    let safeCategory = storeData.category;
    
    // No need to transform category - database constraint expects exactly these values
    // Valid values: 'General Trade', 'Modern Trade', 'Pharmacy', 'Highway Store', 'Petrol Pump store'
    if (![
      'General Trade', 
      'Modern Trade', 
      'Pharmacy', 
      'Highway Store', 
      'Petrol Pump store'
    ].includes(safeCategory)) {
      // Default to General Trade if not a valid value
      safeCategory = 'General Trade';
    }
    
    // Map legacy store type values if needed
    let storeType = storeData.storetype;
    if (storeType && !storeType.startsWith('gt_') && !storeType.startsWith('mt_')) {
      // Try to map legacy store types to new format
      const legacyMappings: Record<string, string> = {
        "Retail": "gt_kirana",
        "Wholesale": "gt_wholesale",
        "Distributor": "gt_wholesale",
        "Chain": "mt_supermarket",
        "Independent": "gt_kirana"
      };
      storeType = legacyMappings[storeType as keyof typeof legacyMappings] || storeType;
    }
    
    // Now validate the store type
    const safeStoreType = normalizeSelectValue(storeType, allowedStoreTypes);
    
    // Handle capitalized days
    const dayMapping: Record<string, string> = {
      "Monday": "monday",
      "Tuesday": "tuesday",
      "Wednesday": "wednesday",
      "Thursday": "thursday",
      "Friday": "friday",
      "Saturday": "saturday",
      "Sunday": "sunday"
    };
    
    let visitDay = storeData.visitday;
    if (visitDay && dayMapping[visitDay as keyof typeof dayMapping]) {
      visitDay = dayMapping[visitDay as keyof typeof dayMapping];
    }
    
    // Handle capitalized frequency
    const frequencyMapping: Record<string, string> = {
      "Daily": "daily",
      "Weekly": "weekly",
      "Biweekly": "biweekly",
      "Monthly": "monthly",
      "Quarterly": "quarterly"
    };
    
    let visitFrequency = storeData.visitfrequency;
    if (visitFrequency && frequencyMapping[visitFrequency as keyof typeof frequencyMapping]) {
      visitFrequency = frequencyMapping[visitFrequency as keyof typeof frequencyMapping];
    }
    
    const safeVisitDay = normalizeSelectValue(visitDay, ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
    const safeVisitFrequency = normalizeSelectValue(visitFrequency, ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly']);
    
    // Add the new store with all fields including the new store_gst field
    const { data, error } = await supabaseAdmin
      .from('stores')
      .insert({
        name: storeData.name,
        address: storeData.address,
        city: storeData.city,
        state: storeData.state,
        postalcode: storeData.postalcode,
        contactperson: storeData.contactperson,
        contactnumber: storeData.contactnumber,
        email: storeData.email,
        category: safeCategory,
        storetype: safeStoreType,
        storesize: safeStoreSize,
        visitday: safeVisitDay,
        visitfrequency: safeVisitFrequency,
        status: storeData.status,
        store_gst: storeData.store_gst
      })
      .select();
    
    if (error) {
      console.error("Error adding store:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Server error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 