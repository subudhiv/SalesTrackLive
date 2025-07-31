"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, User, Clock, MapPin } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function VisitHistoryPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [store, setStore] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchVisits() {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch store details first
        const { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('id, name, address, city, state')
          .eq('id', id)
          .single();
        
        if (storeError) {
          throw storeError;
        }
        
        setStore(storeData);
        
        // Fetch all visits for the store
        const { data: visitsData, error: visitsError } = await supabase
          .from('visits')
          .select('*')
          .eq('storeid', id)
          .order('visitdate', { ascending: false });
        
        if (visitsError) {
          throw visitsError;
        }
        
        // If we have visits, fetch merchandiser profiles separately
        let visitsWithMerchandisers = visitsData || [];
        if (visitsData && visitsData.length > 0) {
          // Get unique merchandiser IDs
          const merchandiserIds = [...new Set(visitsData.map(visit => visit.merchandiserid))].filter(Boolean);
          
          if (merchandiserIds.length > 0) {
            // Fetch profiles for merchandisers
            const { data: merchandisersData, error: merchandisersError } = await supabase
              .from('profiles')
              .select('id, fullname')
              .in('id', merchandiserIds);
              
            if (!merchandisersError && merchandisersData) {
              // Create a map of merchandisers by ID
              const merchandisersMap: Record<string, { id: string; fullname: string }> = merchandisersData.reduce((map, profile) => {
                map[profile.id] = profile;
                return map;
              }, {} as Record<string, { id: string; fullname: string }>);
              
              // Add merchandiser info to each visit
              visitsWithMerchandisers = visitsData.map(visit => ({
                ...visit,
                merchandiser: visit.merchandiserid ? {
                  full_name: merchandisersMap[visit.merchandiserid]?.fullname || 'Unknown'
                } : null
              }));
            }
          }
        }
        
        setVisits(visitsWithMerchandisers);
      } catch (error: any) {
        console.error('Error fetching visits:', error);
        setError('Failed to load visit history. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchVisits();
    }
  }, [id]);
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  const formatTime = (timeString: string) => {
    if (!timeString) return 'N/A';
    return new Date(timeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  if (loading) {
    return <div className="p-6 text-center">Loading visit history...</div>;
  }
  
  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => router.back()}
        >
          Go Back
        </Button>
      </div>
    );
  }
  
  if (!store) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded">
          Store not found.
        </div>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => router.back()}
        >
          Go Back
        </Button>
      </div>
    );
  }
  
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
          <div>
            <h1 className="text-3xl font-bold">Visit History</h1>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span>{store.name} - {store.city}, {store.state}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => router.push(`/dashboard/stores/view/${id}`)}
          >
            View Store Details
          </Button>
        </div>
      </div>
      
      {visits.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 text-gray-700 px-4 py-10 rounded text-center">
          <h3 className="text-lg font-semibold mb-2">No Visit History</h3>
          <p className="text-gray-500">This store has no recorded visits yet.</p>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Merchandiser</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visits.map((visit) => {
                // Calculate duration if check-in and check-out are available
                let duration = 'N/A';
                if (visit.checkintime && visit.checkouttime) {
                  const checkIn = new Date(visit.checkintime);
                  const checkOut = new Date(visit.checkouttime);
                  const durationMs = checkOut.getTime() - checkIn.getTime();
                  const minutes = Math.floor(durationMs / 60000);
                  duration = `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
                }
                
                return (
                  <TableRow key={visit.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span>{formatDate(visit.visitdate)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span>{visit.merchandiser?.full_name || 'Unknown'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-gray-500" />
                        <span>{formatTime(visit.checkintime)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-gray-500" />
                        <span>{formatTime(visit.checkouttime)}</span>
                      </div>
                    </TableCell>
                    <TableCell>{duration}</TableCell>
                    <TableCell>
                      <span className="capitalize">{visit.visittype || 'Regular'}</span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        visit.status === 'completed' 
                          ? 'bg-green-100 text-green-800' 
                          : visit.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800' 
                          : visit.status === 'canceled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {visit.status ? visit.status.charAt(0).toUpperCase() + visit.status.slice(1) : 'Unknown'}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
} 