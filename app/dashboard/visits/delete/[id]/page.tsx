"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, Trash2, Calendar, MapPin } from "lucide-react";

export default function DeleteVisitPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [visit, setVisit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch visit data
  useEffect(() => {
    async function fetchVisit() {
      try {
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
          .eq('id', id)
          .single();
        
        if (error) throw error;
        setVisit(data);
      } catch (error: any) {
        console.error("Error fetching visit:", error);
        setError("Failed to load visit information");
      } finally {
        setLoading(false);
      }
    }
    
    fetchVisit();
  }, [id]);
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };
  
  // Handle delete
  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    
    try {
      const response = await fetch('/api/visits/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ visitId: id }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete visit');
      }
      
      // Navigate back to visits page after successful deletion
      router.push('/dashboard/visits');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting visit:', error);
      setError('Failed to delete visit. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">Loading visit information...</div>
      </div>
    );
  }
  
  if (!visit) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-500">Visit not found</div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold">Delete Visit</h1>
      </div>
      
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Confirm Visit Deletion
          </CardTitle>
          <CardDescription className="text-red-600">
            This action cannot be undone. The visit and all associated data will be permanently deleted.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold">Visit Details</h3>
            <div className="mt-2 space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span>Visit Date: {formatDate(visit.visitdate)}</span>
              </div>
              
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
                <div>
                  <p className="font-medium">{visit.stores?.name || 'Unknown Store'}</p>
                  <p className="text-sm text-gray-600">
                    {visit.stores?.city}, {visit.stores?.state}
                  </p>
                </div>
              </div>
              
              <div>
                <span className="font-medium">Status:</span> {visit.status}
              </div>
              
              <div>
                <span className="font-medium">Visit Type:</span> {visit.visittype || 'Regular'}
              </div>
            </div>
          </div>
          
          <div className="text-sm text-red-700 mt-4">
            <p>Warning: Deleting this visit will also:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Remove all associated check-ins and check-outs</li>
              <li>Delete all merchandising activities recorded during this visit</li>
              <li>Remove inventory changes associated with this visit</li>
            </ul>
          </div>
          
          {error && (
            <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <span>Deleting...</span>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Permanently
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
} 