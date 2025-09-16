"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { Button } from "@/components/ui/button";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { MapPin, Users, CalendarCheck, PieChart, Clock, RefreshCw, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import MapWrapper from "./MapWrapper";
// import GoogleMapsTest from "./GoogleMapsTest"; // Not needed as MapWrapper now uses GoogleMapsTest

interface MerchandiserStatus {
  id: string;
  merchandiser_id: string;
  first_login_date?: string;
  stores_assigned_date?: string;
  is_active: boolean;
  current_session_id?: string;
  last_location_latitude?: number;
  last_location_longitude?: number;
  last_location_timestamp?: string;
  admin_id?: string;
  createdat?: string;
  updatedat?: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
    phone?: string;
  };
}

interface MerchandiserSession {
  id: string;
  merchandiser_id: string;
  login_time: string;
  logout_time?: string;
  total_distance_km?: number;
  stores_visited?: number;
  session_duration_min?: number;
  data_usage_mb?: number;
  status: string;
  admin_id?: string;
  createdat?: string;
  updatedat?: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
  };
}

export default function FieldForceClient() {
  const [activeStatuses, setActiveStatuses] = useState<MerchandiserStatus[]>([]);
  const [activeSessions, setActiveSessions] = useState<MerchandiserSession[]>([]);
  const [loading, setLoading] = useState({
    statuses: true,
    sessions: true
  });
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabValue = searchParams.get('tab') || 'live';
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchStatuses = async () => {
    setLoading(prev => ({ ...prev, statuses: true }));
    try {
      console.log("Fetching merchandiser statuses...");
      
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
      
      // Fetch data based on user role
      let data = null;
      let error = null;
      
      if (userRole === 'admin') {
        // Admin sees all merchandiser statuses under their admin_id
        const result = await supabaseClient
          .from('merchandiser_status')
          .select(`
            *,
            profiles:merchandiser_id (id, fullname, email, phone)
          `)
          .eq('admin_id', user.id)
          .eq('is_active', true)
          .limit(20);
        data = result.data;
        error = result.error;
      } else if (userRole === 'manager') {
        // Manager sees statuses from their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabaseClient
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            const result = await supabaseClient
              .from('merchandiser_status')
              .select(`
                *,
                profiles:merchandiser_id (id, fullname, email, phone)
              `)
              .in('merchandiser_id', merchandiserIds)
              .eq('is_active', true)
              .limit(20);
            data = result.data;
            error = result.error;
          } else {
            // No merchandisers assigned, return empty result
            data = [];
            error = null;
          }
        } else {
          // No profile ID, return empty result
          data = [];
          error = null;
        }
      } else {
        // Other roles cannot access field force data
        data = [];
        error = null;
      }
      
      if (error) {
        console.error('Error fetching merchandiser statuses:', error);
        setActiveStatuses([]);
        return;
      }
      
      console.log('Fetched merchandiser statuses:', data);
      setActiveStatuses(data || []);

      // Also fetch active sessions
      fetchActiveSessions();
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error), error);
      setActiveStatuses([]);
    } finally {
      setLoading(prev => ({ ...prev, statuses: false }));
    }
  };

  const fetchActiveSessions = async () => {
    setLoading(prev => ({ ...prev, sessions: true }));
    try {
      console.log("Fetching active sessions...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      const { data, error } = await supabaseClient
        .from('merchandiser_sessions')
        .select(`
          *,
          profiles:merchandiser_id (id, fullname, email)
        `)
        .eq('admin_id', user.id)
        .eq('status', 'active')
        .is('logout_time', null)
        .order('login_time', { ascending: false })
        .limit(20);
      
      if (error) {
        console.error('Error fetching active sessions:', error);
        setActiveSessions([]);
        return;
      }
      
      console.log('Fetched active sessions:', data);
      setActiveSessions(data || []);
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error), error);
      setActiveSessions([]);
    } finally {
      setLoading(prev => ({ ...prev, sessions: false }));
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    if (user) {
      fetchStatuses();
    }
  }, [user]);

  // Calculate metrics
  const activeCount = activeStatuses.filter(status => status.is_active).length;
  const activeSessionCount = activeSessions.length;

  // Stores visited today (from active sessions)
  const storesVisitedToday = activeSessions.reduce((total, session) => total + (session.stores_visited || 0), 0);
  
  // Total distance (from active sessions)
  const totalDistance = activeSessions.reduce((total, session) => total + (session.total_distance_km || 0), 0);

  // Format date and time
  const formatDateTime = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Invalid Date';
    }
  };

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString();
    } catch {
      return 'Invalid Date';
    }
  };

  // Format time
  const formatTime = (timeString?: string) => {
    if (!timeString) return '-';
    try {
      const date = new Date(timeString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Invalid Date';
    }
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    router.push(`/dashboard/field-force?tab=${value}`, { scroll: false });
  };

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Field Force Management</h1>
        
        <Button variant="outline" onClick={() => {
          fetchStatuses();
        }}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Data
        </Button>
      </div>

      <Tabs value={tabValue} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid grid-cols-1 w-full max-w-xl">
          <TabsTrigger value="live">Live Tracking</TabsTrigger>
        </TabsList>
        
        <TabsContent value="live" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Active Merchandisers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <div className="text-2xl font-bold">{activeCount}</div>
                  </div>
                </CardContent>
              </Card>
            </MagicCard>
            
            <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Stores Visited Today</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <div className="text-2xl font-bold">{storesVisitedToday}</div>
                  </div>
                </CardContent>
              </Card>
            </MagicCard>
            
            <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Distance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <PieChart className="h-4 w-4 text-muted-foreground" />
                    <div className="text-2xl font-bold">{totalDistance} km</div>
                  </div>
                </CardContent>
              </Card>
            </MagicCard>
          </div>
          
          <div className="grid grid-cols-1 gap-6">
            <MagicCard enableStars={true} enableBorderGlow={true} glowColor="14, 165, 233" clickEffect={true}>
              <Card>
                <CardHeader>
                  <CardTitle>Live Location Tracking</CardTitle>
                  <CardDescription>Real-time location of your merchandisers</CardDescription>
                </CardHeader>
                <CardContent>
                  <MapWrapper />
                </CardContent>
              </Card>
            </MagicCard>
          </div>
          
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Active Merchandisers</CardTitle>
                <CardDescription>Currently active merchandisers in the field</CardDescription>
              </CardHeader>
              <CardContent>
                {loading.statuses ? (
                  <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
                  </div>
                ) : activeStatuses.filter(status => status.is_active).length > 0 ? (
                  <div className="border rounded-lg overflow-hidden shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="font-medium">Merchandiser</TableHead>
                          <TableHead className="font-medium">Status</TableHead>
                          <TableHead className="font-medium">Last Active</TableHead>
                          <TableHead className="font-medium text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeStatuses
                          .filter(status => status.is_active)
                          .map((status) => (
                            <TableRow key={status.id} className="hover:bg-muted/30">
                              <TableCell>
                                <div className="font-medium">
                                  {status.profiles?.fullname || 'Unknown'}
                                </div>
                                <div className="text-sm text-muted-foreground mt-1">
                                  {status.profiles?.email || 'No email'}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-green-100 text-green-800`}>
                                  {status.is_active ? 'Active' : 'Inactive'}
                                </div>
                              </TableCell>
                              <TableCell>
                                {formatDateTime(status.last_location_timestamp)}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8"
                                >
                                  View Details
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="border rounded-md p-4">
                    <p className="text-muted-foreground text-center py-8">No active merchandisers found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
} 