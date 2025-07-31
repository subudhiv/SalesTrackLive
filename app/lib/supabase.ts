import { createClient, SupabaseClient, PostgrestError } from '@supabase/supabase-js';
import { createBrowserClient } from '@supabase/ssr';

// Initialize the Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('Supabase URL defined:', !!supabaseUrl);
console.log('Supabase Anon Key defined:', !!supabaseAnonKey);

// Types based on the database schema
export type Profile = {
  id: string;
  fullname: string;
  email: string;
  role: 'merchandiser' | 'distributor' | 'manager' | 'admin';
  phone?: string;
  region?: string;
  avatar_url?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  experience_years?: string;
  education?: string;
  assigned_area?: string;
  transport_mode?: string;
  bank_details?: string;
  emergency_contact?: string;
  notes?: string;
  access_code?: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type CompetitorInsight = {
  id: string;
  visit_id: string;
  competitor_name: string;
  product_name: string;
  price: number;
  notes?: string;
  photo?: string;
  createdat: string;
  updatedat: string;
};

export type Store = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  postal_code?: string;
  postalcode?: string;
  category?: string;
  store_type?: string;
  storetype?: string;
  store_size?: string;
  storesize?: string;
  contact_person?: string;
  contactperson?: string;
  contact_number?: string;
  contactnumber?: string;
  email?: string;
  shelf_space?: string;
  shelfspace?: string;
  store_exterior_photo?: string;
  storeexteriorphoto?: string;
  store_interior_photo?: string;
  storeinteriorphoto?: string;
  shelf_photo?: string;
  shelfphoto?: string;
  status?: 'active' | 'inactive' | 'pending';
  createdat?: string;
  updatedat?: string;
  last_visited?: string;
  admin_id?: string;
};

export type StoreInventory = {
  id: string;
  store_id: string;
  product_id: string;
  quantity: number;
  updated_by: string;
  createdat: string;
  updatedat: string;
};

export type Visit = {
  id: string;
  storeid: string;
  merchandiserid: string;
  checkintime?: string;
  checkouttime?: string;
  status: string;
  visittype: string;
  visitdate: string;
  notes?: string;
  questionnaire_data?: any;
  photos?: any;
  createdat: string;
  updatedat: string;
  admin_id?: string;
};

export type VisitDetail = {
  id: string;
  visit_id: string;
  detail_type: string;
  detail_value: string;
  photo?: string;
  createdat: string;
  updatedat: string;
};

export type Product = {
  id: string;
  name: string;
  description?: string;
  mrp: number; // MRP value
  image?: string;
  sku?: string;
  barcode?: string;
  category?: string;
  brand?: string;
  hsn_code?: string;
  gst_percentage?: number;
  max_discount?: number;
  is_active?: boolean;
  createdat?: string;
  updatedat?: string;
  sale_price?: number;
  admin_id?: string;
};

export type ProductScheme = {
  id: string;
  product_id: string;
  scheme_id: string;
  createdat: string;
  updatedat: string;
};

export type ProductReturn = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  reason_id: string;
  notes?: string;
  createdat: string;
  updatedat: string;
};

export type ReturnReason = {
  id: string;
  reason: string;
  is_active: boolean;
  createdat: string;
  updatedat: string;
};

export type Scheme = {
  id: string;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  discount_percentage: number;
  min_order_quantity: number;
  is_active: boolean;
  createdat: string;
  updatedat: string;
};

export type SampleItem = {
  id: string;
  visit_id: string;
  product_id: string;
  quantity: number;
  reason: string;
  createdat: string;
  updatedat: string;
};

export type PosmItem = {
  id: string;
  visit_id: string;
  type: string;
  quantity: number;
  notes?: string;
  photo?: string;
  createdat: string;
  updatedat: string;
};

export type Order = {
  id: string;
  storeid: string;
  visit_id: string;
  totalamount: number;
  payment_method: string;
  credit_type?: string;
  credit_days?: number;
  status: string;
  createdat: string;
  updatedat: string;
  admin_id?: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number; // Base price before tax
  sale_price: number; // Final price including tax
  discount_percentage: number;
  scheme_id?: string;
  notes?: string;
  createdat: string;
  updatedat: string;
};

// Check if environment variables are defined
let supabase: SupabaseClient;
let getProfilesFn: () => Promise<Profile[]>;
let getMerchandisersFn: () => Promise<Profile[]>;
let getStoresFn: () => Promise<Store[]>;
let getActiveStoresFn: () => Promise<Store[]>; 
let getVisitsFn: () => Promise<any[]>;
let getRecentVisitsFn: (limit?: number) => Promise<any[]>;
let getProductsFn: () => Promise<Product[]>;
let getActiveProductsFn: () => Promise<Product[]>;
let getOrdersFn: () => Promise<any[]>;
let getRecentOrdersFn: (limit?: number) => Promise<any[]>;
let getOrderItemsFn: (orderId: string) => Promise<any[]>;
let getCompetitorInsightsFn: () => Promise<CompetitorInsight[]>;
let getVisitDetailsFn: (visitId: string) => Promise<VisitDetail[]>;
let getStoreInventoryFn: (storeId: string) => Promise<StoreInventory[]>;
let getSchemesFn: () => Promise<Scheme[]>;
let getActiveSchemesFn: () => Promise<Scheme[]>;
let getProductSchemesFn: (productId: string) => Promise<ProductScheme[]>;
let getProductReturnsFn: () => Promise<ProductReturn[]>;
let getReturnReasonsFn: () => Promise<ReturnReason[]>;
let getSampleItemsFn: (visitId: string) => Promise<SampleItem[]>;
let getPosmItemsFn: (visitId: string) => Promise<PosmItem[]>;
let getDashboardStatsFn: () => Promise<{
  activeStores: number;
  merchandisers: number;
  visitsThisMonth: number;
  ordersThisMonth: number;
  revenueThisMonth: number;
}>;

// Modify the withAuth function to always use the hardcoded admin ID
// and ensure it returns the same type as the callback
const withAuth = async <T>(callback: (userId: string) => Promise<T>, defaultValue: T = [] as unknown as T): Promise<T> => {
  try {
    // Initialize a fresh client to ensure we have the latest session
    const freshClient = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    // Get the current session using the fresh client
    const { data: { session } } = await freshClient.auth.getSession();
    
    if (!session) {
      console.log('No authenticated session found in withAuth, checking supabase client...');
      
      // Try getting session from the global supabase client as fallback
      const { data: { session: fallbackSession } } = await supabase.auth.getSession();
      
      if (!fallbackSession) {
        throw new Error('No authenticated session found');
      }
      
      const userId = fallbackSession.user.id;
      console.log(`Got user ID from fallback session: ${userId}`);
      return await callback(userId);
    }
    
    const userId = session.user.id;
    console.log(`Got user ID from fresh session: ${userId}`);
    return await callback(userId);
  } catch (error) {
    console.error('Error in withAuth:', error);
    console.log('No authenticated user found, returning default value');
    // Return the provided default value
    return defaultValue;
  }
};

// Helper function to log detailed error information
const logError = (context: string, error: PostgrestError | unknown) => {
  if (!error) {
    console.error(`Error in ${context}: Unknown error (null or undefined)`);
    return;
  }
  
  if (typeof error === 'object' && error !== null) {
    if (Object.keys(error).length === 0) {
      console.error(`Error in ${context}: Empty error object`);
      return;
    }
    
    const postgrestError = error as PostgrestError;
    console.error(`Error in ${context}:`, {
      message: postgrestError.message || 'No message',
      details: postgrestError.details || 'No details',
      hint: postgrestError.hint || 'No hint',
      code: postgrestError.code || 'No code'
    });
  } else {
    console.error(`Error in ${context}:`, error);
  }
};

// Add a helper function for getting the current user with retry logic
const getCurrentUser = async (retries = 3, delay = 500): Promise<string | null> => {
  for (let i = 0; i < retries; i++) {
    try {
      console.log(`Attempt ${i + 1}/${retries} to get current user...`);
      const { data: authData } = await supabase.auth.getSession();
      const currentUserId = authData?.session?.user?.id;
      
      if (currentUserId) {
        console.log(`Successfully got current user: ${currentUserId}`);
        return currentUserId;
      }
      
      // If we haven't returned yet and there are more retries, wait before trying again
      if (i < retries - 1) {
        console.log(`No user found, retrying in ${delay}ms... (${i + 1}/${retries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        // Increase delay for next retry (exponential backoff)
        delay = delay * 1.5;
      }
    } catch (error) {
      console.error(`Error getting current user (attempt ${i + 1}/${retries}):`, error);
      // If there are more retries, wait before trying again
      if (i < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
        // Increase delay for next retry (exponential backoff)
        delay = delay * 1.5;
      }
    }
  }
  
  console.warn("Failed to get current user after all retry attempts");
  return null;
};

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase environment variables are not defined:');
  if (!supabaseUrl) console.error('- NEXT_PUBLIC_SUPABASE_URL is missing');
  if (!supabaseAnonKey) console.error('- NEXT_PUBLIC_SUPABASE_ANON_KEY is missing');
  
  // Provide dummy values during development
  const dummyUrl = 'https://placeholder.supabase.co';
  const dummyKey = 'placeholder-key';
  
  console.warn('Using placeholder Supabase values for development');
  
  supabase = createClient(dummyUrl, dummyKey);
  
  // Mock data functions
  getProfilesFn = async () => [];
  getMerchandisersFn = async () => [];
  getStoresFn = async () => [];
  getActiveStoresFn = async () => [];
  getVisitsFn = async () => [];
  getRecentVisitsFn = async () => [];
  getProductsFn = async () => [];
  getActiveProductsFn = async () => [];
  getOrdersFn = async () => [];
  getRecentOrdersFn = async () => [];
  getOrderItemsFn = async () => [];
  getCompetitorInsightsFn = async () => [];
  getVisitDetailsFn = async () => [];
  getStoreInventoryFn = async () => [];
  getSchemesFn = async () => [];
  getActiveSchemesFn = async () => [];
  getProductSchemesFn = async () => [];
  getProductReturnsFn = async () => [];
  getReturnReasonsFn = async () => [];
  getSampleItemsFn = async () => [];
  getPosmItemsFn = async () => [];
  
  getDashboardStatsFn = async () => {
    return {
      activeStores: 0,
      merchandisers: 0,
      visitsThisMonth: 0,
      ordersThisMonth: 0,
      revenueThisMonth: 0
    };
  };
} else {
  try {
    console.log('Initializing Supabase with URL and Key');
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log('Supabase client initialized successfully');
    
    // Test connection
    const testConnection = async () => {
      try {
        const result = await supabase.from('profiles').select('count', { count: 'exact', head: true });
        console.log('Supabase connection test:', result.error ? 'Failed' : 'Successful');
      } catch (err) {
        console.error('Supabase connection test failed:', err);
      }
    };
    
    testConnection();
  } catch (error) {
    console.error('Error initializing Supabase client:', error);
    // Fallback to dummy client
    supabase = createClient('https://placeholder.supabase.co', 'placeholder-key');
  }
  
  // Fetch user profiles
  getProfilesFn = async () => {
      console.log('Fetching profiles...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching profiles for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('profiles')
          .select('*')
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching profiles', error);
        return [];
      }
        
      console.log(`Fetched ${data?.length || 0} profiles`);
        return data || [];
    } catch (error) {
        console.error('Error fetching profiles:', error);
      return [];
    }
    }, []);
  };
  
  // Fetch merchandisers (profiles with role = merchandiser)
  getMerchandisersFn = async () => {
      console.log('Fetching merchandisers...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching merchandisers for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
          .eq('role', 'merchandiser')
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching merchandisers', error);
        return [];
      }
        
        return data || [];
    } catch (error) {
        console.error('Error fetching merchandisers:', error);
      return [];
    }
    }, []);
  };
  
  // Fetch stores
  getStoresFn = async () => {
      console.log('Fetching stores...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching stores for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('stores')
          .select('*')
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching stores', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} stores`);
      return data || [];
    } catch (error) {
        console.error('Error fetching stores:', error);
      return [];
    }
    }) || [];
  };
  
  // Fetch active stores
  getActiveStoresFn = async () => {
      console.log('Fetching active stores...');
      
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching active stores for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('stores')
        .select('*')
          .eq('admin_id', currentUserId)
        .eq('status', 'active');
      
      if (error) {
          logError('Error fetching active stores', error);
          return [];
      }
      
      console.log(`Fetched ${data?.length || 0} active stores`);
        return data || [];
    } catch (error) {
        console.error('Error fetching active stores:', error);
      return [];
    }
    }) || [];
  };
  
  // Fetch visits
  getVisitsFn = async () => {
      console.log('Fetching visits...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching visits for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
        const { data, error } = await supabase
        .from('visits')
        .select(`
          *,
          stores:storeid (
            id,
            name,
            address,
            city,
            state
          )
        `)
          .eq('admin_id', currentUserId);
      
        if (error) {
          logError('Error fetching visits', error);
        return [];
      }
      
        console.log(`Fetched ${data?.length || 0} visits`);
        return data || [];
    } catch (error) {
        console.error('Error fetching visits:', error);
      return [];
    }
    }) || [];
  };
  
  // Fetch recent visits
  getRecentVisitsFn = async (limit = 5) => {
    console.log(`Fetching ${limit} recent visits...`);
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching recent visits for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
        const { data, error } = await supabase
        .from('visits')
        .select(`
          *,
            stores:storeid (*),
            merchandisers:merchandiserid (*)
        `)
          .order('createdat', { ascending: false })
          .limit(limit)
          .eq('admin_id', currentUserId);
      
        if (error) {
          logError('Error fetching recent visits', error);
        return [];
      }
      
        if (!data || data.length === 0) {
          console.log('No recent visits found');
        } else {
          console.log(`Fetched ${data.length} recent visits`);
              }
        
        return data || [];
    } catch (error) {
        console.error('Error fetching recent visits:', error);
      return [];
    }
    }, []);
  };
  
  // Fetch products
  getProductsFn = async () => {
      console.log('Fetching products...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching products for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('products')
          .select('*')
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching products', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} products`);
      return data || [];
    } catch (error) {
        console.error('Error fetching products:', error);
      return [];
    }
    });
  };
  
  // Fetch active products
  getActiveProductsFn = async () => {
      console.log('Fetching active products...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching active products for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('products')
        .select('*')
          .eq('is_active', true)
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching active products', error);
        return [];
      }
      
      if (!data || data.length === 0) {
          console.log('No active products found');
        } else {
          console.log(`Fetched ${data.length} active products`);
        }
        
        return data || [];
    } catch (error) {
        console.error('Error fetching active products:', error);
      return [];
    }
    });
  };
  
  // Fetch orders with store information
  getOrdersFn = async (limit?: number) => {
      console.log('Fetching orders...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching orders for user ID: ${currentUserId}`);
        
        // Build the query
        let query = supabase
        .from('orders')
          .select(`
            *,
            stores:storeid (
              id,
              name,
              address,
              city,
              state
            )
          `)
          .eq('admin_id', currentUserId)
        .order('createdat', { ascending: false });
        
        // Apply limit if provided
        if (limit) {
          query = query.limit(limit);
        }
        
        const { data, error } = await query;
      
      if (error) {
          logError('Error fetching orders', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} orders`);
        return data || [];
    } catch (error) {
        console.error('Error fetching orders:', error);
      return [];
    }
    }) || [];
  };
  
  // Fetch recent orders
  getRecentOrdersFn = async (limit = 5) => {
      console.log(`Fetching ${limit} recent orders...`);
      
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching recent orders for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('orders')
          .select('*, stores:storeid(name, contactperson, contactnumber, address)')
        .order('createdat', { ascending: false })
          .limit(limit)
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching recent orders', error);
        return [];
      }
      
        if (!data || data.length === 0) {
          console.log('No recent orders found');
        } else {
          console.log(`Fetched ${data.length} recent orders`);
        }
        
        return data || [];
    } catch (error) {
        console.error('Error fetching recent orders:', error);
      return [];
    }
    });
  };
  
  // Fetch order items for a specific order
  getOrderItemsFn = async (orderId: string) => {
    try {
      console.log(`Fetching order items for order ${orderId}...`);
      
      // First get the order to check admin_id
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('admin_id')
        .eq('id', orderId)
        .single();
      
      if (orderError || !orderData) {
        logError('Error fetching order', orderError || new Error('Order not found'));
        return [];
      }
      
      // Now fetch order items with admin_id filter
      const { data, error } = await supabase
        .from('order_items')
        .select(`
          *,
          products:product_id (
            id,
            name,
            mrp,
            image,
            hsn_code,
            gst_percentage
          )
        `)
        .eq('order_id', orderId)
        .eq('admin_id', orderData.admin_id);
      
      if (error) {
        logError('Error fetching order items', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} order items`);
      return data || [];
    } catch (error) {
      logError('Error fetching order items', error);
      return [];
    }
  };
  
  // Fetch competitor insights
  getCompetitorInsightsFn = async () => {
      console.log('Fetching competitor insights...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching competitor insights for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('competitor_insights')
        .select(`
          *,
          visits:visit_id (
            id,
            visitdate,
            merchandiserid,
            storeid
          )
          `)
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching competitor insights', error);
        return [];
      }
        
      console.log(`Fetched ${data?.length || 0} competitor insights`);
        return data || [];
    } catch (error) {
        console.error('Error fetching competitor insights:', error);
      return [];
    }
    });
  };
  
  // Fetch visit details for a specific visit
  getVisitDetailsFn = async (visitId: string) => {
    try {
      console.log(`Fetching details for visit ${visitId}...`);
      
      // First get the visit to check admin_id
      const { data: visitData, error: visitError } = await supabase
        .from('visits')
        .select('admin_id')
        .eq('id', visitId)
        .single();
      
      if (visitError || !visitData) {
        logError('Error fetching visit', visitError || new Error('Visit not found'));
        return [];
      }
      
      // Now fetch visit details with admin_id filter
      const { data, error } = await supabase
        .from('visitdetails')
        .select('*')
        .eq('visit_id', visitId)
        .eq('admin_id', visitData.admin_id);
      
      if (error) {
        logError('Error fetching visit details', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} visit details`);
      return data || [];
    } catch (error) {
      logError('Error fetching visit details', error);
      return [];
    }
  };
  
  // Fetch store inventory for a specific store
  getStoreInventoryFn = async (storeId: string) => {
    try {
      console.log(`Fetching inventory for store ${storeId}...`);
      
      // First get the store to check admin_id
      const { data: storeData, error: storeError } = await supabase
        .from('stores')
        .select('admin_id')
        .eq('id', storeId)
        .single();
      
      if (storeError || !storeData) {
        logError('Error fetching store', storeError || new Error('Store not found'));
        return [];
      }
      
      // Now fetch store inventory with admin_id filter
      const { data, error } = await supabase
        .from('store_inventory')
        .select(`
          *,
          products:product_id (
            id,
            name,
            mrp,
            image,
            hsn_code,
            gst_percentage
          )
        `)
        .eq('store_id', storeId)
        .eq('admin_id', storeData.admin_id);
      
      if (error) {
        logError('Error fetching store inventory', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} inventory items`);
      return data || [];
    } catch (error) {
      logError('Error fetching store inventory', error);
      return [];
    }
  };
  
  // Fetch all schemes
  getSchemesFn = async () => {
      console.log('Fetching schemes...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching schemes for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('schemes')
          .select('*')
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching schemes', error);
        return [];
      }
        
      console.log(`Fetched ${data?.length || 0} schemes`);
        return data || [];
    } catch (error) {
        console.error('Error fetching schemes:', error);
      return [];
    }
    });
  };
  
  // Fetch active schemes
  getActiveSchemesFn = async () => {
      console.log('Fetching active schemes...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching active schemes for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('schemes')
        .select('*')
          .eq('admin_id', currentUserId)
          .eq('status', 'active');
      
      if (error) {
          logError('Error fetching active schemes', error);
        return [];
      }
        
      console.log(`Fetched ${data?.length || 0} active schemes`);
        return data || [];
    } catch (error) {
        console.error('Error fetching active schemes:', error);
      return [];
    }
    });
  };
  
  // Fetch schemes for a specific product
  getProductSchemesFn = async (productId: string) => {
    try {
      console.log(`Fetching schemes for product ${productId}...`);
      
      // First get the product to check admin_id
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('admin_id')
        .eq('id', productId)
        .single();
      
      if (productError || !productData) {
        logError('Error fetching product', productError || new Error('Product not found'));
        return [];
      }
      
      // Now fetch product schemes with admin_id filter
      const { data, error } = await supabase
        .from('product_schemes')
        .select(`
          *,
          schemes:scheme_id (
            id,
            name,
            description,
            discount_percentage,
            start_date,
            end_date,
            is_active
          )
        `)
        .eq('product_id', productId)
        .eq('admin_id', productData.admin_id);
      
      if (error) {
        logError('Error fetching product schemes', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} product schemes`);
      return data || [];
    } catch (error) {
      logError('Error fetching product schemes', error);
      return [];
    }
  };
  
  // Fetch product returns
  getProductReturnsFn = async () => {
      console.log('Fetching product returns...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching product returns for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('product_returns')
        .select(`
          *,
          products:product_id (
            id,
            name,
            price,
            image
          ),
          reasons:reason_id (
            id,
            reason
          ),
          orders:order_id (
            id,
            storeid,
            totalamount,
              createdat
          )
          `)
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching product returns', error);
        return [];
      }
        
      console.log(`Fetched ${data?.length || 0} product returns`);
        return data || [];
    } catch (error) {
        console.error('Error fetching product returns:', error);
      return [];
    }
    }, []);
  };
  
  // Fetch return reasons
  getReturnReasonsFn = async () => {
      console.log('Fetching return reasons...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching return reasons for user ID: ${currentUserId}`);
        
        // Always filter by admin_id for proper multi-tenant isolation
      const { data, error } = await supabase
        .from('return_reasons')
          .select('*')
          .eq('admin_id', currentUserId);
      
      if (error) {
          logError('Error fetching return reasons', error);
        return [];
      }
        
      console.log(`Fetched ${data?.length || 0} return reasons`);
        return data || [];
    } catch (error) {
        console.error('Error fetching return reasons:', error);
      return [];
    }
    }, []);
  };
  
  // Fetch sample items for a specific visit
  getSampleItemsFn = async (visitId: string) => {
    try {
      console.log(`Fetching sample items for visit ${visitId}...`);
      
      // First get the visit to check admin_id
      const { data: visitData, error: visitError } = await supabase
        .from('visits')
        .select('admin_id')
        .eq('id', visitId)
        .single();
      
      if (visitError || !visitData) {
        logError('Error fetching visit', visitError || new Error('Visit not found'));
        return [];
      }
      
      // Now fetch sample items with admin_id filter
      const { data, error } = await supabase
        .from('sample_items')
        .select(`
          *,
          products:product_id (
            id,
            name,
            price,
            image
          )
        `)
        .eq('visit_id', visitId)
        .eq('admin_id', visitData.admin_id);
      
      if (error) {
        logError('Error fetching sample items', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} sample items`);
      return data || [];
    } catch (error) {
      logError('Error fetching sample items', error);
      return [];
    }
  };
  
  // Fetch POSM items for a specific visit
  getPosmItemsFn = async (visitId: string) => {
    try {
      console.log(`Fetching POSM items for visit ${visitId}...`);
      
      // First get the visit to check admin_id
      const { data: visitData, error: visitError } = await supabase
        .from('visits')
        .select('admin_id')
        .eq('id', visitId)
        .single();
      
      if (visitError || !visitData) {
        logError('Error fetching visit', visitError || new Error('Visit not found'));
        return [];
      }
      
      // Now fetch POSM items with admin_id filter
      const { data, error } = await supabase
        .from('posm_items')
        .select('*')
        .eq('visit_id', visitId)
        .eq('admin_id', visitData.admin_id);
      
      if (error) {
        logError('Error fetching POSM items', error);
        return [];
      }
      
      console.log(`Fetched ${data?.length || 0} POSM items`);
      return data || [];
    } catch (error) {
      logError('Error fetching POSM items', error);
      return [];
    }
  };
  
  // Fetch dashboard stats
  getDashboardStatsFn = async () => {
    console.log('Fetching dashboard stats...');
    
    return withAuth(async (currentUserId) => {
      try {
        console.log(`Fetching dashboard stats for user ID: ${currentUserId}`);
        
        // ALWAYS filter by admin_id - don't check if data exists first
        // This ensures proper multi-tenant isolation
        
        // Get merchandiser count
        const { count: merchandisersCount, error: merchandisersError } = await supabase
          .from('profiles')
          .select('count', { count: 'exact', head: true })
          .eq('role', 'merchandiser')
          .eq('admin_id', currentUserId);
        
        if (merchandisersError) {
          logError('Error fetching merchandisers count', merchandisersError);
          return {
            merchandisers: 0,
            ordersThisMonth: 0,
            revenueThisMonth: 0,
            activeStores: 0,
            visitsThisMonth: 0
          };
        }
        
        // Get current month's first day
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        
        // Get orders count for current month
        const { data: ordersData, count: ordersCount, error: ordersError } = await supabase
          .from('orders')
          .select('count, totalamount', { count: 'exact' })
          .gte('createdat', firstDayOfMonth)
          .eq('admin_id', currentUserId);
        
        if (ordersError) {
          logError('Error fetching orders count', ordersError);
          return {
            merchandisers: merchandisersCount || 0,
            ordersThisMonth: 0,
            revenueThisMonth: 0,
            activeStores: 0,
            visitsThisMonth: 0
          };
        }
        
        // Calculate total revenue from orders
        const revenueThisMonth = ordersData?.reduce((sum, order) => sum + (order.totalamount || 0), 0) || 0;
        
        // Get active stores count
        const { count: storesCount, error: storesError } = await supabase
          .from('stores')
          .select('count', { count: 'exact', head: true })
          .eq('status', 'active')
          .eq('admin_id', currentUserId);
          
        if (storesError) {
          logError('Error fetching stores count', storesError);
          return {
            merchandisers: merchandisersCount || 0,
            ordersThisMonth: ordersCount || 0,
            revenueThisMonth: revenueThisMonth,
            activeStores: 0,
            visitsThisMonth: 0
          };
      }
  
        // Get visits count for current month
        const { count: visitsCount, error: visitsError } = await supabase
          .from('visits')
          .select('count', { count: 'exact', head: true })
          .gte('createdat', firstDayOfMonth)
          .eq('admin_id', currentUserId);
        
        if (visitsError) {
          logError('Error fetching visits count', visitsError);
          return {
            merchandisers: merchandisersCount || 0,
            ordersThisMonth: ordersCount || 0,
            revenueThisMonth: revenueThisMonth,
            activeStores: storesCount || 0,
            visitsThisMonth: 0
          };
        }
        
        return {
          merchandisers: merchandisersCount || 0,
          ordersThisMonth: ordersCount || 0,
          revenueThisMonth: revenueThisMonth,
          activeStores: storesCount || 0,
          visitsThisMonth: visitsCount || 0
        };
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      return {
        merchandisers: 0,
        ordersThisMonth: 0,
          revenueThisMonth: 0,
          activeStores: 0,
          visitsThisMonth: 0
      };
    }
    }, {
      merchandisers: 0,
      ordersThisMonth: 0,
      revenueThisMonth: 0,
      activeStores: 0,
      visitsThisMonth: 0
    });
  };
}

// Export the appropriate functions and client
export const getProfiles = getProfilesFn;
export const getMerchandisers = getMerchandisersFn;
export const getStores = getStoresFn;
export const getActiveStores = getActiveStoresFn;
export const getVisits = getVisitsFn;
export const getRecentVisits = getRecentVisitsFn;
export const getProducts = getProductsFn;
export const getActiveProducts = getActiveProductsFn;
export const getOrders = getOrdersFn;
export const getRecentOrders = getRecentOrdersFn;
export const getOrderItems = getOrderItemsFn;
export const getCompetitorInsights = getCompetitorInsightsFn;
export const getVisitDetails = getVisitDetailsFn;
export const getStoreInventory = getStoreInventoryFn;
export const getSchemes = getSchemesFn;
export const getActiveSchemes = getActiveSchemesFn;
export const getProductSchemes = getProductSchemesFn;
export const getProductReturns = getProductReturnsFn;
export const getReturnReasons = getReturnReasonsFn;
export const getSampleItems = getSampleItemsFn;
export const getPosmItems = getPosmItemsFn;
export const getDashboardStats = getDashboardStatsFn;

export { supabase }; 