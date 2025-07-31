"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader } from "@googlemaps/js-api-loader";

// Get API key directly
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

// Log API key at module load time to verify it's available
console.log("GoogleMapsTest - API Key available:", !!GOOGLE_MAPS_API_KEY);
console.log("GoogleMapsTest - API Key value:", GOOGLE_MAPS_API_KEY);

export default function GoogleMapsTest() {
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  
  const mapRef = useRef<HTMLDivElement>(null);

  const initMap = async () => {
    try {
      console.log("Initializing test Google Maps...");
      console.log("API Key available:", !!GOOGLE_MAPS_API_KEY);
      
      // Log environment to help with debugging
      console.log("Environment:", {
        NODE_ENV: process.env.NODE_ENV,
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY_LENGTH: GOOGLE_MAPS_API_KEY ? GOOGLE_MAPS_API_KEY.length : 0,
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY_PREFIX: GOOGLE_MAPS_API_KEY ? GOOGLE_MAPS_API_KEY.substring(0, 5) + "..." : "N/A"
      });
      
      if (!GOOGLE_MAPS_API_KEY) {
        throw new Error("Google Maps API key is not configured");
      }
      
      // Check if map ref is available first
      if (!mapRef.current) {
        console.log("Map ref not ready, waiting...");
        return;
      }
      
      // Clear any previous content
      if (mapRef.current) {
        mapRef.current.innerHTML = '';
      }
      
      // Add explicit inline styling
      if (mapRef.current) {
        mapRef.current.style.height = "400px";
        mapRef.current.style.width = "100%";
      }
      
      console.log("Loading Google Maps...");
      const loader = new Loader({
        apiKey: GOOGLE_MAPS_API_KEY,
        version: "weekly",
        libraries: ["geometry", "places"]
      });

      const google = await loader.load();
      console.log("Google Maps loaded successfully");
      
      // Create the map instance
      console.log("Creating map instance...");
      const mapInstance = new google.maps.Map(mapRef.current, {
        center: { lat: 20.5937, lng: 78.9629 }, // Center of India
        zoom: 5,
      });
      
      console.log("Map instance created successfully");
      setMap(mapInstance);
      setMapLoaded(true);
      
      // Add a marker to test
      new google.maps.Marker({
        position: { lat: 20.5937, lng: 78.9629 },
        map: mapInstance,
        title: "Test Marker"
      });
      
    } catch (error) {
      console.error("Error loading Google Maps:", error);
      setError(`Failed to load map: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  useEffect(() => {
    let isMounted = true;
    
    const loadMap = async () => {
      if (!isMounted) return;
      await initMap();
    };

    loadMap();
    
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <h2 className="font-bold text-lg mb-4">Google Maps Test</h2>
        <p className="mb-2">API Key: {GOOGLE_MAPS_API_KEY ? '✅ Available' : '❌ Missing'}</p>
        
        <div 
          className="w-full h-[400px] bg-gray-100 rounded-md my-4 relative"
          ref={mapRef}
          style={{ 
            height: "400px", 
            width: "100%", 
            position: "relative" 
          }}
        />
        
        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-md">
            {error}
            <Button
              onClick={() => {
                setError(null);
                setMapLoaded(false);
                if (mapRef.current) mapRef.current.innerHTML = '';
                initMap();
              }}
              className="mt-2"
              size="sm"
            >
              Retry
            </Button>
          </div>
        )}
        
        {mapLoaded && !error && (
          <div className="p-4 bg-green-50 text-green-700 rounded-md">
            Google Maps loaded successfully!
          </div>
        )}
      </CardContent>
    </Card>
  );
} 