"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { format, subDays } from "date-fns";
import { RefreshCcw, Filter, CalendarIcon, UserIcon, MapPin, Route } from "lucide-react";
import { supabase } from "@/app/lib/supabase";
import type { LocationEvent } from "@/schema";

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

// Get API key directly to avoid env loading issues
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

type RouteData = {
  merchandiser_id: string;
  merchandiser_name: string;
  locations: Array<{
    latitude: number;
    longitude: number;
    timestamp: string;
  }>;
};

export default function AdvancedLocationMap() {
  const [routes, setRoutes] = useState<RouteData[]>([]);
  const [merchandisers, setMerchandisers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedMerchandiserId, setSelectedMerchandiserId] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  const fetchMerchandisers = async () => {
    try {
      // Get all merchandisers who have location data
      const { data: locationEvents, error: locationError } = await supabase
        .from("location_events")
        .select("merchandiser_id")
        .limit(1000);
      
      if (locationError) {
        throw new Error("Failed to fetch location events");
      }
      
      if (!locationEvents || locationEvents.length === 0) {
        setMerchandisers([]);
        return;
      }
      
      // Get unique merchandiser IDs
      const merchandiserIds = [...new Set(locationEvents.map(event => event.merchandiser_id))];
      
      // Get merchandiser profiles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, fullname")
        .in("id", merchandiserIds);
      
      if (profilesError) {
        throw new Error("Failed to fetch merchandiser profiles");
      }
      
      setMerchandisers(profiles || []);
    } catch (err) {
      console.error("Error fetching merchandisers:", err);
    }
  };

  const fetchRouteData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Format date for filtering
      const filterDate = date ? format(date, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
      
      // Build query to get location events
      let locationQuery = supabase
        .from("location_events")
        .select("*")
        .gte("timestamp", `${filterDate}T00:00:00`)
        .lte("timestamp", `${filterDate}T23:59:59`)
        .order("timestamp", { ascending: true }); // Order by time ascending to get chronological path
      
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
        setRoutes([]);
        setLoading(false);
        return;
      }
      
      // Get merchandiser names from profiles
      const merchandiserIds = [...new Set(locationEvents.map(event => event.merchandiser_id))];
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, fullname")
        .in("id", merchandiserIds);
      
      if (profilesError) {
        console.error("Error fetching profiles:", profilesError);
      }
      
      // Group locations by merchandiser
      const routeData: Record<string, RouteData> = {};
      
      locationEvents.forEach(event => {
        if (!routeData[event.merchandiser_id]) {
          const profile = profiles?.find(p => p.id === event.merchandiser_id);
          
          routeData[event.merchandiser_id] = {
            merchandiser_id: event.merchandiser_id,
            merchandiser_name: profile?.fullname || "Unknown",
            locations: []
          };
        }
        
        routeData[event.merchandiser_id].locations.push({
          latitude: event.latitude,
          longitude: event.longitude,
          timestamp: event.timestamp
        });
      });
      
      console.log("Route data:", routeData);
      setRoutes(Object.values(routeData));

    } catch (err) {
      console.error("Error fetching route data:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch route data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMerchandisers();
    fetchRouteData();
  }, []);

  // Refetch when filters change
  useEffect(() => {
    fetchRouteData();
  }, [date, selectedMerchandiserId]);

  const handleQuickDateSelection = (days: number) => {
    const newDate = days === 0 ? new Date() : subDays(new Date(), days);
    setDate(newDate);
  };

  // Generate a static map URL with path
  const generateStaticMapUrl = () => {
    if (!routes || routes.length === 0) {
      return `https://maps.googleapis.com/maps/api/staticmap?center=20.5937,78.9629&zoom=5&size=1000x500&key=${GOOGLE_MAPS_API_KEY}`;
    }

    let url = `https://maps.googleapis.com/maps/api/staticmap?size=1000x500&key=${GOOGLE_MAPS_API_KEY}`;

    // Add markers and paths for each route
    routes.forEach((route, routeIndex) => {
      const color = ['red', 'green', 'blue', 'yellow', 'purple', 'orange', 'brown', 'pink'][routeIndex % 8];

      if (route.locations && route.locations.length > 0) {
        // Add start marker
        url += `&markers=color:${color}|label:S|${route.locations[0].latitude},${route.locations[0].longitude}`;
        
        // Add end marker if different location
        const lastLocation = route.locations[route.locations.length - 1];
        url += `&markers=color:${color}|label:E|${lastLocation.latitude},${lastLocation.longitude}`;

        // Add path
        url += `&path=color:0x${color}|weight:3`;
        route.locations.forEach(loc => {
          url += `|${loc.latitude},${loc.longitude}`;
        });
      }
    });

    return url;
  };

  // Generate iframe URL for embedded Google Maps with route
  const generateMapEmbedUrl = () => {
    if (!routes || routes.length === 0 || !routes[0]?.locations || routes[0].locations.length === 0) {
      return `https://www.google.com/maps/embed/v1/view?key=${GOOGLE_MAPS_API_KEY}&center=20.5937,78.9629&zoom=5`;
    }

    const route = routes[0]; // We'll focus on the first route for the iframe
    const start = route.locations[0];
    const end = route.locations[route.locations.length - 1];
    
    // Build waypoints string if we have intermediate points (limit to 23 total due to URL length restrictions)
    let waypoints = "";
    if (route.locations.length > 2) {
      // Get a subset of points (maximum 8 intermediate points to avoid URL length issues)
      const step = Math.max(1, Math.floor(route.locations.length / 8));
      const wayPointLocations = route.locations
        .slice(1, -1) // Skip start and end
        .filter((_, i) => i % step === 0)
        .slice(0, 8); // Maximum 8 waypoints
      
      if (wayPointLocations.length > 0) {
        waypoints = "&waypoints=";
        wayPointLocations.forEach((loc, i) => {
          if (i > 0) waypoints += "|";
          waypoints += `${loc.latitude},${loc.longitude}`;
        });
      }
    }

    return `https://www.google.com/maps/embed/v1/directions?key=${GOOGLE_MAPS_API_KEY}&origin=${start.latitude},${start.longitude}&destination=${end.latitude},${end.longitude}${waypoints}&mode=driving`;
  };

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center gap-4">
            <p className="text-red-500">{error}</p>
            <Button variant="outline" onClick={fetchRouteData}>
              <RefreshCcw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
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
        </div>
        
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={fetchRouteData}>
            <RefreshCcw className="h-4 w-4 mr-2" />
            Refresh Map
          </Button>
        </div>
      </div>
      
      {showFilters && (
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
      )}
      
      {loading ? (
        <Card>
          <CardContent className="p-6">
            <div className="h-[500px] w-full flex items-center justify-center bg-slate-100">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="relative">
          {routes.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              {/* Map */}
              <div className="lg:col-span-3">
                <Card>
                  <CardContent className="p-0">
                            <iframe
                      src={generateMapEmbedUrl()}
                              width="100%"
                      height="500"
                              style={{ border: 0 }}
                              allowFullScreen
                              loading="lazy"
                              referrerPolicy="no-referrer-when-downgrade"
                    ></iframe>
                  </CardContent>
                </Card>
              </div>
              
              {/* Route List */}
              <div className="lg:col-span-1">
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-4">Route Details</h3>
                    <div className="space-y-3 max-h-[460px] overflow-y-auto">
                      {routes.map((route, index) => (
                        <div key={route.merchandiser_id} className="border rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500', '#800080'][index % 8] }}
                            />
                            <span className="font-medium text-sm">{route.merchandiser_name}</span>
                          </div>
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p>Points: {route.locations.length}</p>
                            <p>Start: {new Date(route.locations[0]?.timestamp).toLocaleTimeString()}</p>
                            <p>End: {new Date(route.locations[route.locations.length - 1]?.timestamp).toLocaleTimeString()}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <div className="h-[400px] border rounded-md flex items-center justify-center">
              <div className="text-center">
                <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No route data available for {date ? format(date, "MMM d, yyyy") : "today"}</p>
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
    </div>
  );
} 