"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format, subDays } from "date-fns";
import { RefreshCcw, Filter, CalendarIcon, UserIcon, MapPin, Route } from "lucide-react";
import { supabase } from "@/app/lib/supabase";
import type { LocationEvent } from "@/schema";
import AdvancedLocationMap from "./AdvancedLocationMap";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type LocationData = {
  merchandiser_id: string;
  merchandiser_name: string;
  latitude: number;
  longitude: number;
  timestamp: string;
};

export default function LocationMap() {
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [merchandisers, setMerchandisers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useAdvancedMap, setUseAdvancedMap] = useState(true);
  
  // Filters
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedMerchandiserId, setSelectedMerchandiserId] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  const fetchMerchandisers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, fullname")
        .eq("role", "merchandiser");
      
      if (error) {
        throw new Error("Failed to fetch merchandisers");
      }
      
      setMerchandisers(data || []);
    } catch (err) {
      console.error("Error fetching merchandisers:", err);
    }
  };

  const fetchLocations = async () => {
    try {
      setLoading(true);
      setError(null);

      // Format date for filtering
      const filterDate = date ? format(date, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
      
      // Fetch active merchandisers
      const { data: merchandiserStatuses, error: merchandisersError } = await supabase
        .from("merchandiser_status")
        .select(`
          merchandiser_id,
          profiles:merchandiser_id (id, fullname)
        `)
        .eq("is_active", true);
      
      if (merchandisersError) {
        throw new Error("Failed to fetch merchandiser statuses");
      }
      
      // Build query to get location events
      let locationQuery = supabase
        .from("location_events")
        .select("*")
        .gte("timestamp", `${filterDate}T00:00:00`)
        .lte("timestamp", `${filterDate}T23:59:59`)
        .order("timestamp", { ascending: false });
      
      // Apply merchandiser filter if selected
      if (selectedMerchandiserId && selectedMerchandiserId !== "all") {
        locationQuery = locationQuery.eq("merchandiser_id", selectedMerchandiserId);
      }
      
      // Fetch the location events
      const { data: locationEvents, error: locationsError } = await locationQuery;
      
      if (locationsError) {
        throw new Error("Failed to fetch location events");
      }
      
      if (!locationEvents || locationEvents.length === 0) {
        setLocations([]);
        setLoading(false);
        return;
      }
      
      // Get latest location for each merchandiser
      const latestLocations: Record<string, LocationEvent> = {};
      locationEvents.forEach(event => {
        if (!latestLocations[event.merchandiser_id] || 
            new Date(event.timestamp) > new Date(latestLocations[event.merchandiser_id].timestamp)) {
          latestLocations[event.merchandiser_id] = event;
        }
      });
      
      // Map to location data
      const locationData: LocationData[] = Object.values(latestLocations).map(event => {
        const merchandiserStatus = merchandiserStatuses?.find(m => m.merchandiser_id === event.merchandiser_id);
        // Fix the profiles property access
        const profileData = merchandiserStatus?.profiles as any;
        return {
          merchandiser_id: event.merchandiser_id,
          merchandiser_name: profileData?.fullname || "Unknown",
          latitude: event.latitude,
          longitude: event.longitude,
          timestamp: event.timestamp
        };
      });
      
      setLocations(locationData);

    } catch (err) {
      console.error("Error fetching location data:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch location data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMerchandisers();
    fetchLocations();
    
    // Setup real-time subscription for location events
    const channel = supabase
      .channel('location_updates')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'location_events'
      }, (payload) => {
        // Only refresh if we're viewing today's data
        const today = new Date();
        const viewingToday = date && 
          format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
          
        // If the new location is from today, refresh the data
        if (viewingToday) {
          fetchLocations();
        }
      })
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Refetch when filters change
  useEffect(() => {
    fetchLocations();
  }, [date, selectedMerchandiserId]);

  const handleQuickDateSelection = (days: number) => {
    const newDate = days === 0 ? new Date() : subDays(new Date(), days);
    setDate(newDate);
  };

  if (error) {
    return (
      <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col items-center justify-center gap-4">
              <p className="text-red-500">{error}</p>
              <Button variant="outline" onClick={fetchLocations}>
                <RefreshCcw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </MagicCard>
    );
  }

  return (
    <div className="space-y-4">
      {useAdvancedMap ? (
        <AdvancedLocationMap />
      ) : (
        <>
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <Button
                variant={showFilters ? "default" : "outline"}
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4 mr-2" />
                {showFilters ? "Hide Filters" : "Show Filters"}
              </Button>
              
              <div className="hidden md:flex gap-2">
                <Button variant="outline" size="sm" onClick={() => handleQuickDateSelection(0)}>
                  Today
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleQuickDateSelection(1)}>
                  Yesterday
                </Button>
              </div>
              
              <Button
                variant={useAdvancedMap ? "default" : "outline"}
                onClick={() => setUseAdvancedMap(!useAdvancedMap)}
              >
                {useAdvancedMap ? <Route className="h-4 w-4 mr-2" /> : <MapPin className="h-4 w-4 mr-2" />}
                {useAdvancedMap ? "Advanced Map" : "Simple Map"}
              </Button>
            </div>
            
            <Button size="sm" variant="outline" onClick={fetchLocations}>
              <RefreshCcw className="h-4 w-4 mr-2" />
              Refresh Map
            </Button>
          </div>
          
          {showFilters && (
            <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
              <Card className="mb-4">
                <CardContent className="p-4 grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="date">Select Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : "Select a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="flex flex-col gap-2">
                  <Label htmlFor="merchandiser">Merchandiser</Label>
                  <Select
                    value={selectedMerchandiserId}
                    onValueChange={(value) => setSelectedMerchandiserId(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All Merchandisers" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Merchandisers</SelectItem>
                      {merchandisers.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.fullname}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-end">
                  <Button onClick={() => {
                    setDate(new Date());
                    setSelectedMerchandiserId("all");
                  }}>
                    Reset Filters
                  </Button>
                </div>
              </CardContent>
            </Card>
            </MagicCard>
          )}
          
          {loading ? (
            <MagicCard enableStars={true} enableBorderGlow={true} glowColor="107, 114, 128" clickEffect={true}>
              <Card>
                <CardContent className="p-6">
                  <Skeleton className="h-[400px] w-full" />
                </CardContent>
              </Card>
            </MagicCard>
          ) : (
            <div className="relative">
              {locations.length > 0 ? (
                <div className="h-[500px] border rounded-md bg-slate-100">
                  {/* Add map integration here. Using a placeholder for now */}
                  <div className="h-full w-full flex flex-col items-center justify-center">
                    <p className="font-medium">Map Placeholder</p>
                    <p className="text-sm text-muted-foreground">
                      {locations.length} merchandiser{locations.length !== 1 ? 's' : ''} on {date ? format(date, "MMM d, yyyy") : "today"}
                    </p>
                    
                    <div className="mt-4 max-h-[300px] overflow-y-auto w-full max-w-md">
                      <ul className="space-y-2">
                        {locations.map((loc) => (
                          <li key={loc.merchandiser_id} className="bg-white p-3 rounded-md shadow-sm text-sm">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center">
                                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center mr-2">
                                  <UserIcon className="h-4 w-4" />
                                </div>
                                <p className="font-semibold">{loc.merchandiser_name}</p>
                              </div>
                              <div className="text-xs bg-primary/10 px-2 py-1 rounded-full">
                                {new Date(loc.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2">
                              Location: {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-[400px] border rounded-md flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-muted-foreground">No location data available for {date ? format(date, "MMM d, yyyy") : "today"}</p>
                    {date && date.getTime() !== new Date().setHours(0,0,0,0) && (
                      <Button variant="link" onClick={() => setDate(new Date())}>
                        View today's data instead
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
} 