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
    const { id, storeData } = await request.json();
    
    if (!id || !storeData) {
      return NextResponse.json({ error: 'Store ID and data are required' }, { status: 400 });
    }
    
    console.log("Updating store with ID:", id);
    
    // First get the current store data
    const { data: currentStore, error: fetchError } = await supabaseAdmin
      .from('stores')
      .select('*')
      .eq('id', id)
      .single();
      
    if (fetchError) {
      console.error("Error fetching current store data:", fetchError);
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    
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
    
    // Map to proper case for database constraint
    if (safeCategory === "general_trade") safeCategory = "General Trade";
    if (safeCategory === "modern_trade") safeCategory = "Modern Trade";
    
    // Handle legacy category values
    if (safeCategory === "General Trade" || safeCategory === "Modern Trade" || 
        safeCategory === "Pharmacy" || safeCategory === "Highway Store" || 
        safeCategory === "Petrol Pump store") {
      // These values match the constraint, keep them as is
    } else {
      // Default to General Trade if not a valid value
      safeCategory = "General Trade";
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
      "Monday": "Monday",
      "Tuesday": "Tuesday",
      "Wednesday": "Wednesday",
      "Thursday": "Thursday",
      "Friday": "Friday",
      "Saturday": "Saturday",
      "Sunday": "Sunday",
      "monday": "Monday",
      "tuesday": "Tuesday",
      "wednesday": "Wednesday", 
      "thursday": "Thursday",
      "friday": "Friday",
      "saturday": "Saturday",
      "sunday": "Sunday"
    };
    
    let visitDay = storeData.visitday;
    if (visitDay && dayMapping[visitDay]) {
      visitDay = dayMapping[visitDay];
    } else if (visitDay) {
      // Default to Monday if not recognized
      visitDay = "Monday";
    }
    
    // Handle capitalized frequency
    const frequencyMapping: Record<string, string> = {
      "Daily": "daily",
      "Weekly": "weekly",
      "Biweekly": "biweekly",
      "Monthly": "monthly",
      "daily": "daily",
      "weekly": "weekly",
      "biweekly": "biweekly",
      "monthly": "monthly",
      "quarterly": "monthly" // Map quarterly to monthly since it's not in allowed values
    };
    
    let visitFrequency = storeData.visitfrequency;
    if (visitFrequency && frequencyMapping[visitFrequency]) {
      visitFrequency = frequencyMapping[visitFrequency];
    } else if (visitFrequency) {
      // Default to weekly if not recognized
      visitFrequency = "weekly";
    }
    
    // We don't need to normalize anymore, just use the mapped value
    const safeVisitFrequency = visitFrequency;
    
    const safeVisitDay = visitDay;
    
    // Update the store with all fields including the new store_gst field
    const { data, error } = await supabaseAdmin
      .from('stores')
      .update({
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
        shelfspace: storeData.shelfspace,
        numberofshelves: storeData.numberofshelves,
        customersperday: storeData.customersperday,
        rushhourtimestart: storeData.rushhourtimestart,
        rushhourtimeend: storeData.rushhourtimeend,
        hasposm: storeData.hasposm,
        availableposmspace: storeData.availableposmspace,
        pricingcompliance: storeData.pricingcompliance,
        competitorpresence: storeData.competitorpresence ? 
          (typeof storeData.competitorpresence === 'string' ? 
            JSON.parse(storeData.competitorpresence) : storeData.competitorpresence) : null,
        visitday: safeVisitDay,
        visitfrequency: safeVisitFrequency,
        preferredvisittime: storeData.preferredvisittime,
        potentialrating: storeData.potentialrating,
        accessibilityrating: storeData.accessibilityrating,
        hasvisitpermission: storeData.hasvisitpermission,
        hasmerchandisingpermission: storeData.hasmerchandisingpermission,
        storeexteriorphoto: storeData.storeexteriorphoto,
        storeinteriorphoto: storeData.storeinteriorphoto,
        shelfphoto: storeData.shelfphoto,
        notes: storeData.notes,
        status: storeData.status,
        store_gst: storeData.store_gst,
        updatedat: new Date().toISOString()
      })
      .eq('id', id)
      .select();
    
    if (error) {
      console.error("Error updating store:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Server error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 