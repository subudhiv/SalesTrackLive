"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Users, PieChart, RefreshCw } from "lucide-react";
import MapWrapper from "./MapWrapper";

interface MerchandiserStatus {
  id: string;
  merchandiser_id: string;
  is_active: boolean;
  last_location_timestamp?: string;
  admin_id?: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
  };
}

interface MerchandiserSession {
  id: string;
  merchandiser_id: string;
  total_distance_km?: number;
  stores_visited?: number;
  status: string;
  admin_id?: string;
}

export default function LiveTrackingClient() {
  const [activeStatuses, setActiveStatuses] = useState<MerchandiserStatus[]>([]);
  const [activeSessions, setActiveSessions] = useState<MerchandiserSession[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchStatuses = async () => {
    setLoading(true);
    try {
      console.log("Fetching merchandiser statuses...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      const { data, error } = await supabaseClient
        .from('merchandiser_status')
        .select(`
          *,
          profiles:merchandiser_id (id, fullname, email)
        `)
        .eq('admin_id', user.id)
        .eq('is_active', true)
        .limit(20);
      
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
      setLoading(false);
    }
  };

  const fetchActiveSessions = async () => {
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
  const storesVisitedToday = activeSessions.reduce((total, session) => total + (session.stores_visited || 0), 0);
  const totalDistance = activeSessions.reduce((total, session) => total + (session.total_distance_km || 0), 0);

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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
      </div>
      
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Live Location Tracking</CardTitle>
            <CardDescription>Real-time location of your merchandisers</CardDescription>
          </CardHeader>
          <CardContent>
            <MapWrapper />
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 