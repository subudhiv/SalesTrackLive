"use client";

import dynamic from "next/dynamic";
// import GoogleMapsTest from "./GoogleMapsTest";

// Restore dynamic import for AdvancedLocationMap
const AdvancedLocationMap = dynamic(
  () => import("./AdvancedLocationMap"),
  { ssr: false, loading: () => <div className="h-[400px] border rounded-md flex items-center justify-center"><p>Loading map...</p></div> }
);

export default function MapWrapper() {
  // Return the AdvancedLocationMap component
  return <AdvancedLocationMap />;
} 