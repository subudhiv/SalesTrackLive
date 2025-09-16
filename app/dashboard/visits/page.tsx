"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Calendar, MapPin, Store, User, Search, ArrowLeft, RefreshCw, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";

import MagicCard from "@/components/MagicCard";
interface Visit {
  id: string;
  visitdate: string;
  status?: string;
  visittype?: string;
  merchandiserid?: string;
  storeid?: string;
  stores?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    state?: string;
  };
  [key: string]: any;
}

interface Merchandiser {
  id: string;
  fullname: string;
  email?: string;
  region?: string;
  [key: string]: any;
}

export default function VisitsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const merchandiserId = searchParams.get('merchandiserid');
  const statusFilter = searchParams.get('status');
  
  const [visits, setVisits] = useState<Visit[]>([]);
  const [merchandiser, setMerchandiser] = useState<Merchandiser | null>(null);
  const [loading, setLoading] = useState(true);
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

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log("Fetching visits data...");
      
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
      
      // Build query based on user role
      let query;
      
      if (userRole === 'admin') {
        // Admin sees all visits under their admin_id
        query = supabase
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
          .eq('admin_id', user.id)
          .order('visitdate', { ascending: false });
      } else if (userRole === 'manager') {
        // Manager sees visits from their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabase
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            query = supabase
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
              .in('merchandiserid', merchandiserIds)
              .order('visitdate', { ascending: false });
          } else {
            // No merchandisers assigned, return empty result
            setVisits([]);
            setLoading(false);
            return;
          }
        } else {
          // No profile ID, return empty result
          setVisits([]);
          setLoading(false);
          return;
        }
      } else {
        // Other roles cannot access visits
        setVisits([]);
        setLoading(false);
        return;
      }
      
      // Apply additional filters based on URL parameters
      if (merchandiserId) {
        query = query.eq('merchandiserid', merchandiserId);
      }
      
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }
      
      const { data: visitsData, error: visitsError } = await query;
      
      if (visitsError) {
        console.error('Error fetching visits:', visitsError.message, visitsError);
        setVisits([]);
        return;
      }
      
      console.log('Fetched visits:', visitsData);
      setVisits(visitsData || []);
      
      // If merchandiserId is provided, fetch merchandiser details
      if (merchandiserId) {
        try {
          // Use the API to fetch merchandiser with admin_id
          const response = await fetch(`/api/profiles/${merchandiserId}?admin_id=${user.id}`);
          if (response.ok) {
            const merchandiserData = await response.json();
            setMerchandiser(merchandiserData);
          } else {
            const errorText = await response.text();
            console.error('Error fetching merchandiser:', response.status, errorText);
            setMerchandiser(null);
          }
        } catch (apiError) {
          console.error('API error fetching merchandiser:', apiError instanceof Error ? apiError.message : String(apiError), apiError);
          setMerchandiser(null);
        }
      }
      // If we have visits with merchandisers, fetch their data
      else if (visitsData && visitsData.length > 0) {
        // Get unique merchandiser IDs from visits
        const merchandiserIds = [...new Set(
          visitsData
            .filter(visit => visit.merchandiserid)
            .map(visit => visit.merchandiserid)
        )];
        
        if (merchandiserIds.length > 0) {
          console.log("Fetching merchandiser data for visits...");
          const { data: merchandiserData, error: merchandiserError } = await supabase
            .from('profiles')
            .select('id, fullname, email, region')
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
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error), error);
      setVisits([]);
      setMerchandiser(null);
    } finally {
      setLoading(false);
    }
  };
  
  // Filter visits by search query and other filters
  const filteredVisits = visits.filter(visit => {
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = (
        visit.stores?.name?.toLowerCase().includes(query) ||
        visit.stores?.city?.toLowerCase().includes(query) ||
        visit.status?.toLowerCase().includes(query)
      );
      if (!matchesSearch) return false;
    }
    
    // Apply merchandiser filter
    if (merchandiserFilter !== 'all') {
      if (visit.merchandiserid !== merchandiserFilter) return false;
    }
    
    // Apply manager filter
    if (managerFilter !== 'all') {
      if (managerFilter === 'my-team') {
        // This is already handled by the role-based filtering in fetchData
      } else {
        // For specific manager filter, this would need to be handled differently
        // For now, just return true
      }
    }
    
    return true;
  });
  
  // Fetch data when component mounts or when filters change
  useEffect(() => {
    if (user) {
      fetchFilters();
      fetchData();
    }
  }, [user, merchandiserId, statusFilter]);
  
  // Remove the problematic useEffect that was causing infinite loop
  
  // filteredVisits is now defined above with all filters
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };
  
  // Calculate metrics
  const totalVisits = visits.length;
  const completedVisits = visits.filter(visit => visit.status === 'completed').length;
  const pendingVisits = visits.filter(visit => visit.status === 'pending').length;
  const inProgressVisits = visits.filter(visit => visit.status === 'in-progress').length;
  const cancelledVisits = visits.filter(visit => visit.status === 'cancelled').length;
  
  // Calculate completion rate
  const completionRate = totalVisits > 0 ? Math.round((completedVisits / totalVisits) * 100) : 0;
  
  // Get unique stores visited
  const uniqueStoresVisited = [...new Set(visits.map(visit => visit.storeid))].length;
  
  // Get visits by date for this month
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const visitsThisMonth = visits.filter(visit => new Date(visit.visitdate) >= firstDayOfMonth).length;
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">
            {merchandiser 
              ? `Visits for ${merchandiser.fullname}` 
              : statusFilter 
                ? `${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Visits` 
                : "All Visits"
            }
          </h1>
        </div>
        <Button variant="outline" onClick={fetchData} title="Refresh data">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      
      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Visits</CardTitle>
              <div className="h-4 w-4 text-muted-foreground">
                <Store className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalVisits}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {visitsThisMonth} this month
              </p>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
              <div className="h-4 w-4 text-green-500">
                <Calendar className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completionRate}%</div>
              <div className="mt-2 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-500 rounded-full" 
                  style={{ width: `${completionRate}%` }}
                ></div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="14, 165, 233" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Stores Visited</CardTitle>
              <div className="h-4 w-4 text-blue-500">
                <MapPin className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{uniqueStoresVisited}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Unique stores
              </p>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Visit Status</CardTitle>
              <div className="h-4 w-4 text-purple-500">
                <User className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-1"></div>
                <span>Completed: {completedVisits}</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-yellow-500 mr-1"></div>
                <span>Pending: {pendingVisits}</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-blue-500 mr-1"></div>
                <span>In Progress: {inProgressVisits}</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-red-500 mr-1"></div>
                <span>Cancelled: {cancelledVisits}</span>
              </div>
            </div>
          </CardContent>
        </Card>
        </MagicCard>
      </div>
      
      {merchandiser && (
        <Card>
          <CardHeader>
            <CardTitle>Merchandiser Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                <User className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">{merchandiser.fullname}</h2>
                <p className="text-gray-500">{merchandiser.email}</p>
                {merchandiser.region && (
                  <p className="text-sm mt-1">Region: {merchandiser.region}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search visits..."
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
          
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
              <Button 
                variant={!statusFilter ? "default" : "outline"} 
                size="sm"
                onClick={() => router.push('/dashboard/visits')}
              >
                All
              </Button>
              <Button 
                variant={statusFilter === 'completed' ? "default" : "outline"} 
                size="sm"
                className={statusFilter === 'completed' ? "bg-green-600" : ""}
                onClick={() => router.push('/dashboard/visits?status=completed')}
              >
                Completed
              </Button>
              <Button 
                variant={statusFilter === 'pending' ? "default" : "outline"} 
                size="sm"
                className={statusFilter === 'pending' ? "bg-yellow-600" : ""}
                onClick={() => router.push('/dashboard/visits?status=pending')}
              >
                Pending
              </Button>
              <Button 
                variant={statusFilter === 'in-progress' ? "default" : "outline"} 
                size="sm"
                className={statusFilter === 'in-progress' ? "bg-blue-600" : ""}
                onClick={() => router.push('/dashboard/visits?status=in-progress')}
              >
                In Progress
              </Button>
            </div>
            
            <div className="text-sm text-gray-500 whitespace-nowrap">
              {filteredVisits.length} visit{filteredVisits.length !== 1 ? 's' : ''} found
            </div>
          </div>
        </div>
        
        {/* Filter Summary */}
        {(merchandiserFilter !== 'all' || managerFilter !== 'all' || searchQuery) && (
          <div className="p-3 bg-muted/30 border border-border rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Active Filters:</span>
              {merchandiserFilter !== 'all' && (
                <span className="px-2 py-1 bg-muted rounded">
                  Merchandiser: {merchandisers.find(m => m.id === merchandiserFilter)?.fullname || 'Unknown'}
                </span>
              )}
              {managerFilter !== 'all' && (
                <span className="px-2 py-1 bg-muted rounded">
                  Manager: {managers.find(m => m.id === managerFilter)?.fullname || 'Unknown'}
                </span>
              )}
              {searchQuery && (
                <span className="px-2 py-1 bg-muted rounded">
                  Search: "{searchQuery}"
                </span>
              )}
            </div>
          </div>
        )}
        
        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : filteredVisits.length === 0 ? (
          <div className="flex flex-col justify-center items-center py-12 border rounded-lg bg-gray-50">
            <Calendar className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-600">No visits found</p>
            <p className="text-sm text-gray-500 mt-1">Try adjusting your search or filter criteria</p>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-medium">S.No</TableHead>
                  <TableHead className="font-medium">Store</TableHead>
                  <TableHead className="font-medium">Visit Date</TableHead>
                  <TableHead className="font-medium">Status</TableHead>
                  <TableHead className="font-medium">Visit Type</TableHead>
                  <TableHead className="font-medium text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVisits.map((visit, index) => (
                  <TableRow key={visit.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-center">{index + 1}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{visit.stores?.name || 'Unknown Store'}</div>
                        <div className="text-sm text-muted-foreground flex items-center mt-1">
                          <MapPin className="mr-1 h-3 w-3" />
                          {visit.stores?.city}, {visit.stores?.state}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Calendar className="mr-2 h-4 w-4 text-gray-500" />
                        {formatDate(visit.visitdate)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        visit.status === 'completed' 
                          ? 'bg-green-100 text-green-800' 
                          : visit.status === 'in-progress' 
                          ? 'bg-blue-100 text-blue-800'
                          : visit.status === 'cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {visit.status}
                      </div>
                    </TableCell>
                    <TableCell>{visit.visittype || 'Regular'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() => router.push(`/dashboard/visits/${visit.id}`)}
                        >
                          View Details
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
} 