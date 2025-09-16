"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, Plus, Search, MapPin, Phone, Mail, Store, ShoppingBag, Layers, Truck, Users, Calendar, RefreshCw, XCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import MagicCard from "@/components/MagicCard";
// Define types for our data
interface StoreData {
  id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  status?: string;
  category?: string;
  storetype?: string;
  contactperson?: string;
  contactnumber?: string;
  email?: string;
  store_gst?: string;
  [key: string]: any;
}

interface VisitData {
  id: string;
  storeid: string;
  visitdate: string;
  status?: string;
  merchandiserid?: string;
  merchandisers?: {
    id: string;
    fullname: string;
  };
  [key: string]: any;
}

interface StoreWithStats extends StoreData {
  totalVisits: number;
  lastVisitDate: string;
  assignedMerchandiser: string;
}

export default function StoresPage() {
  const [stores, setStores] = useState<StoreData[]>([]);
  const [visits, setVisits] = useState<VisitData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [merchandiserFilter, setMerchandiserFilter] = useState<string>("all");
  const [managerFilter, setManagerFilter] = useState<string>("all");
  const [merchandisers, setMerchandisers] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);
  const { user } = useAuth();
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  // Function to fetch merchandisers and managers for filters
  const fetchFilters = async () => {
    try {
      if (!user?.id) return;
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin';
      let userProfileId = null;
      
      try {
        const profileResponse = await fetch(`/api/profiles/${user.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          userRole = profileData.role || 'admin';
          userProfileId = profileData.id;
        }
      } catch (error) {
        console.error("Error getting user profile:", error);
      }
      
      if (userRole === 'admin') {
        // Admin sees all merchandisers and managers under their admin_id
        const [merchandisersResult, managersResult] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, fullname, email')
            .eq('role', 'merchandiser')
            .eq('admin_id', user.id)
            .order('fullname'),
          supabase
            .from('profiles')
            .select('id, fullname, email')
            .eq('role', 'manager')
            .eq('admin_id', user.id)
            .order('fullname')
        ]);
        
        setMerchandisers(merchandisersResult.data || []);
        setManagers(managersResult.data || []);
      } else if (userRole === 'manager') {
        // Manager sees only their assigned merchandisers and themselves
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabase
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            const { data: merchandisersData } = await supabase
              .from('profiles')
              .select('id, fullname, email')
              .in('id', merchandiserIds)
              .order('fullname');
            
            setMerchandisers(merchandisersData || []);
            setManagers([{ id: userProfileId, fullname: 'My Team', email: '' }]);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching filters:', error);
    }
  };

  // Function to fetch data that can be called at any time
  const fetchData = async () => {
    setIsLoading(true);
    try {
      console.log("Fetching stores data...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin'; // Default to admin
      let userProfileId = null;
      
      try {
        const profileResponse = await fetch(`/api/profiles/${user.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          userRole = profileData.role || 'admin';
          userProfileId = profileData.id;
        }
      } catch (error) {
        console.error("Error getting user profile:", error);
      }
      
      // Fetch stores based on user role
      let storesData = null;
      let storesError = null;
      
      if (userRole === 'admin') {
        // Admin sees all stores under their admin_id
        const result = await supabase
          .from('stores')
          .select('*')
          .eq('admin_id', user.id);
        storesData = result.data;
        storesError = result.error;
      } else if (userRole === 'manager') {
        // Manager sees stores visited by their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabase
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            // Get unique stores visited by these merchandisers
            const { data: storeVisits } = await supabase
              .from('visits')
              .select('storeid')
              .in('merchandiserid', merchandiserIds);
            
            if (storeVisits && storeVisits.length > 0) {
              const uniqueStoreIds = [...new Set(storeVisits.map(v => v.storeid))];
              
              // Fetch store details for these store IDs
              const result = await supabase
                .from('stores')
                .select('*')
                .in('id', uniqueStoreIds);
              storesData = result.data;
              storesError = result.error;
            } else {
              storesData = [];
              storesError = null;
            }
          } else {
            storesData = [];
            storesError = null;
          }
        } else {
          storesData = [];
          storesError = null;
        }
      } else {
        // Other roles cannot access stores
        storesData = [];
        storesError = null;
      }
      
      if (storesError) {
        console.error("Error fetching stores:", storesError.message, storesError);
        setStores([]);
      } else {
        console.log("Fetched stores:", storesData);
        setStores(storesData || []);
      }
      
      // Fetch visits with admin_id filter - fix the relationship issue by removing the merchandisers join
      const { data: visitsData, error: visitsError } = await supabase
        .from('visits')
        .select(`
          *,
          stores:storeid (*)
        `)
        .eq('admin_id', user.id);
      
      if (visitsError) {
        console.error("Error fetching visits:", visitsError.message, visitsError);
        setVisits([]);
      } else {
        console.log("Fetched visits:", visitsData);
        setVisits(visitsData || []);
        
        // If needed, fetch merchandiser data separately for each visit
        if (visitsData && visitsData.length > 0) {
          // Get unique merchandiser IDs
          const merchandiserIds = [...new Set(visitsData
            .filter(visit => visit.merchandiserid)
            .map(visit => visit.merchandiserid))];
            
          if (merchandiserIds.length > 0) {
            console.log("Fetching merchandiser data for visits...");
            const { data: merchandiserData, error: merchandiserError } = await supabase
              .from('profiles')
              .select('id, fullname')
              .in('id', merchandiserIds);
              
            if (merchandiserError) {
              console.error("Error fetching merchandisers:", merchandiserError.message, merchandiserError);
            } else if (merchandiserData) {
              // Create a map of merchandiser data for easy lookup
              const merchandiserMap = new Map(
                merchandiserData.map(m => [m.id, m])
              );
              
              // Enrich visits with merchandiser data
              const enrichedVisits = visitsData.map(visit => ({
                ...visit,
                merchandiser: visit.merchandiserid ? merchandiserMap.get(visit.merchandiserid) : null
              }));
              
              setVisits(enrichedVisits);
            }
          }
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error instanceof Error ? error.message : String(error), error);
      // Set empty arrays to prevent UI errors
      setStores([]);
      setVisits([]);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Function to apply filters to stores
  const applyFilters = async () => {
    if (merchandiserFilter === 'all' && managerFilter === 'all') {
      return; // No filters to apply
    }
    
    try {
      let filteredStores = [...stores];
      
      // Apply merchandiser filter
      if (merchandiserFilter !== 'all') {
        const storesByMerchandiser = visits.filter(visit => 
          visit.merchandiserid === merchandiserFilter
        ).map(visit => visit.storeid);
        
        filteredStores = filteredStores.filter(store => 
          storesByMerchandiser.includes(store.id)
        );
      }
      
      // Apply manager filter
      if (managerFilter !== 'all') {
        if (managerFilter === 'my-team') {
          // Filter to show only stores visited by merchandisers managed by current user
          // This is already handled by the role-based filtering above
        } else {
          // For admin users, filter by specific manager's team
          const { data: managedMerchandisers } = await supabase
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', managerFilter);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            const storesByManagerTeam = visits.filter(visit => 
              visit.merchandiserid && merchandiserIds.includes(visit.merchandiserid)
            ).map(visit => visit.storeid);
            
            filteredStores = filteredStores.filter(store => 
              storesByManagerTeam.includes(store.id)
            );
          }
        }
      }
      
      console.log("Filtered stores:", filteredStores);
      setStores(filteredStores);
    } catch (error) {
      console.error("Error applying filters:", error);
    }
  };
  
  // Fetch data when component mounts
  useEffect(() => {
    if (user) {
      fetchFilters();
      fetchData();
    }
  }, [user]);
  
  // Apply filters when they change
  useEffect(() => {
    if (user && stores.length > 0 && visits.length > 0) {
      applyFilters();
    }
  }, [merchandiserFilter, managerFilter, stores, visits]);
  
  // Get active stores
  const activeStores = stores.filter(store => store.status === 'active');
  
  // Get unique regions
  const regions = [...new Set(stores.map(store => {
    // Normalize region names to handle case sensitivity and whitespace
    if (!store.state) return null;
    
    // Special case for Tamil Nadu/Tamilnadu - normalize to a single form
    const state = store.state.trim().toLowerCase();
    if (state === 'tamil nadu' || state === 'tamilnadu') {
      return 'tamilnadu';
    }
    
    // Remove spaces for better normalization
    return state.replace(/\s+/g, '');
  }))].filter(Boolean) as string[];
  
  // Get unique store categories
  const categories = [...new Set(stores.map(store => store.category))].filter(Boolean) as string[];
  
  // Get unique store types
  const storeTypes = [...new Set(stores.map(store => store.storetype))].filter(Boolean) as string[];
  
  // Count stores by category
  const storesByCategory = categories.map(category => ({
    category,
    count: stores.filter(store => store.category === category).length
  }));
  
  // Count stores by type
  const storesByType = storeTypes.map(type => ({
    type,
    count: stores.filter(store => store.storetype === type).length
  }));
  
  // Count stores by region
  const storesByRegion = regions.map(region => {
    // For display, use a prettier name based on the normalized region
    let displayRegion = region;
    
    // Special case for Tamilnadu
    if (region === 'tamilnadu') {
      displayRegion = 'Tamil Nadu';
    } else {
      // For other regions, try to add spaces before capital letters and capitalize first letter
      displayRegion = region
        // Add a space before each capital letter
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        // Capitalize first letter of each word
        .split(' ')
        .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
    }
      
    return {
      region: displayRegion,
      count: stores.filter(store => {
        if (!store.state) return false;
        
        // Normalize the store state the same way we did for unique regions
        const storeState = store.state.trim().toLowerCase();
        if (region === 'tamilnadu' && (storeState === 'tamil nadu' || storeState === 'tamilnadu')) {
          return true;
        }
        
        return storeState.replace(/\s+/g, '') === region;
      }).length
    };
  });
  
  // Format store type for display
  const formatStoreType = (type: string | undefined) => {
    if (!type) return 'Unknown';
    
    // Map store type codes to readable names
    const typeMap: Record<string, string> = {
      'gt_kirana': 'Kirana Store',
      'gt_provision': 'Provision Store',
      'gt_medical': 'Medical Store',
      'gt_stationery': 'Stationery Store',
      'gt_panshop': 'Pan Shop',
      'gt_wholesale': 'Wholesale Store',
      'gt_bakery': 'Bakery',
      'gt_fruits': 'Fruits & Vegetables',
      'gt_mobile': 'Mobile Shop',
      'mt_supermarket': 'Supermarket',
      'mt_hypermarket': 'Hypermarket',
      'mt_convenience': 'Convenience Store',
      'mt_wholesale': 'Wholesale Chain',
      'mt_department': 'Department Store',
      'mt_pharmacy': 'Pharmacy Chain',
      'mt_bakery': 'Modern Bakery',
      'mt_ecommerce': 'E-commerce Store'
    };
    
    return typeMap[type] || type;
  };
  
  // Helper function to format region names consistently
  const formatRegion = (region: string | undefined) => {
    if (!region) return 'Unknown';
    
    // Special case for Tamil Nadu/Tamilnadu
    const normalized = region.trim().toLowerCase();
    if (normalized === 'tamil nadu' || normalized === 'tamilnadu') {
      return 'Tamil Nadu';
    }
    
    return region
      .trim()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };
  
  // Calculate stores visited this month
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const storesVisitedThisMonth = [...new Set(
    visits
      .filter(visit => new Date(visit.visitdate) >= firstDayOfMonth)
      .map(visit => visit.storeid)
  )].length;
  
  // Calculate stats for each store
  const storeVisitsMap: StoreWithStats[] = stores.map(store => {
    const storeVisits = visits.filter(visit => visit.storeid === store.id);
    const lastVisit = storeVisits.length > 0 
      ? storeVisits.sort((a, b) => new Date(b.visitdate).getTime() - new Date(a.visitdate).getTime())[0]
      : null;
      
    return {
      ...store,
      totalVisits: storeVisits.length,
      lastVisitDate: lastVisit ? new Date(lastVisit.visitdate).toLocaleDateString() : 'Never',
      // Get merchandiser assigned to most recent visit
      assignedMerchandiser: lastVisit?.merchandiser?.fullname || 'None'
    };
  });

  // Filter stores based on search query
  const filteredStores = storeVisitsMap.filter(store => {
    if (!searchQuery) return true;
    
    const searchTerm = searchQuery.toLowerCase();
    return (
      store.name?.toLowerCase().includes(searchTerm) ||
      store.contactperson?.toLowerCase().includes(searchTerm) ||
      store.address?.toLowerCase().includes(searchTerm) ||
      store.city?.toLowerCase().includes(searchTerm) ||
      store.state?.toLowerCase().includes(searchTerm)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Stores Database</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchData} title="Refresh data">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Stores</CardTitle>
              <Store className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : stores.length}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Stores</CardTitle>
              <Layers className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : activeStores.length}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Regions Covered</CardTitle>
              <MapPin className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : regions.length}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="147, 51, 234" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Stores Visited This Month</CardTitle>
              <Calendar className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : storesVisitedThisMonth}</div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Stores by Category</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center items-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-primary"></div>
                </div>
              ) : storesByCategory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No categories found</p>
              ) : (
              <ul className="space-y-2">
                {storesByCategory.map(item => (
                  <li key={item.category} className="flex items-center justify-between">
                    <span className="text-sm">{item.category}</span>
                    <span className="font-medium">{item.count}</span>
                  </li>
                ))}
              </ul>
              )}
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Stores by Type</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 max-h-40 overflow-y-auto">
                {storesByType.map(item => (
                  <li key={item.type} className="flex items-center justify-between">
                    <span className="text-sm">{formatStoreType(item.type)}</span>
                    <span className="font-medium">{item.count}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Stores by Region</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {storesByRegion.map(item => (
                  <li key={item.region} className="flex items-center justify-between">
                    <span className="text-sm">{item.region}</span>
                    <span className="font-medium">{item.count}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </MagicCard>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search stores..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          {/* Merchandiser Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Search className="mr-2 h-4 w-4" />
                Merchandiser: {merchandiserFilter === 'all' ? 'All' : merchandisers.find(m => m.id === merchandiserFilter)?.fullname || 'Unknown'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Filter by Merchandiser</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setMerchandiserFilter('all')}>
                All Merchandisers
              </DropdownMenuItem>
              {merchandisers.map((merchandiser) => (
                <DropdownMenuItem 
                  key={merchandiser.id} 
                  onClick={() => setMerchandiserFilter(merchandiser.id)}
                >
                  {merchandiser.fullname}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Manager Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Search className="mr-2 h-4 w-4" />
                Manager: {managerFilter === 'all' ? 'All' : managers.find(m => m.id === managerFilter)?.fullname || 'Unknown'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Filter by Manager</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setManagerFilter('all')}>
                All Managers
              </DropdownMenuItem>
              {managers.map((manager) => (
                <DropdownMenuItem 
                  key={manager.id} 
                  onClick={() => setManagerFilter(manager.id)}
                >
                  {manager.fullname}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Clear Filters Button */}
          {(merchandiserFilter !== 'all' || managerFilter !== 'all' || searchQuery) && (
            <Button 
              variant="outline" 
              onClick={() => {
                setMerchandiserFilter('all');
                setManagerFilter('all');
                setSearchQuery('');
              }}
              className="text-red-600 hover:text-red-700"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Clear Filters
            </Button>
          )}
        </div>
        
        <Button variant="outline">Filter by Region</Button>
      </div>
      
      {/* Filter Summary */}
      {(merchandiserFilter !== 'all' || managerFilter !== 'all' || searchQuery) && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <span className="font-medium">Active Filters:</span>
            {merchandiserFilter !== 'all' && (
              <span className="px-2 py-1 bg-blue-100 rounded">
                Merchandiser: {merchandisers.find(m => m.id === merchandiserFilter)?.fullname || 'Unknown'}
              </span>
            )}
            {managerFilter !== 'all' && (
              <span className="px-2 py-1 bg-blue-100 rounded">
                Manager: {managers.find(m => m.id === managerFilter)?.fullname || 'Unknown'}
              </span>
            )}
            {searchQuery && (
              <span className="px-2 py-1 bg-blue-100 rounded">
                Search: "{searchQuery}"
              </span>
            )}
          </div>
        </div>
      )}

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>S.No</TableHead>
              <TableHead>Store Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Last Visit</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStores.map((store, index) => (
              <TableRow key={store.id}>
                <TableCell className="font-medium text-center">{index + 1}</TableCell>
                <TableCell className="font-medium">
                  <div>
                    <div>{store.name}</div>
                    <div className="flex items-center text-xs text-muted-foreground">
                      <MapPin className="mr-1 h-3 w-3" /> {store.address}
                    </div>
                  </div>
                </TableCell>
                <TableCell>{store.category || 'N/A'}</TableCell>
                <TableCell>
                  {store.city}, {formatRegion(store.state)}
                </TableCell>
                <TableCell>
                  <div>
                    <div>{store.contactperson || 'N/A'}</div>
                    {store.contactnumber && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Phone className="mr-1 h-3 w-3" /> {store.contactnumber}
                      </div>
                    )}
                    {store.email && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Mail className="mr-1 h-3 w-3" /> {store.email}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>{store.lastVisitDate}</TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    store.status === 'active'
                      ? 'bg-green-100 text-green-800' 
                      : store.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {store.status || 'Unknown'}
                  </div>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <a href={`/dashboard/stores/view/${store.id}`}>View Details</a>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a href={`/dashboard/stores/visit-history/${store.id}`}>View Visit History</a>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a href={`/dashboard/stores/edit/${store.id}`}>Edit Store Info</a>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" asChild>
                        <a href={`/dashboard/stores/deactivate/${store.id}`}>Deactivate Store</a>
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive font-bold" asChild>
                        <a href={`/dashboard/stores/delete/${store.id}`}>Delete Store</a>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}