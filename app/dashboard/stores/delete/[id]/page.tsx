"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, Trash2 } from "lucide-react";

export default function DeleteStorePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [store, setStore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch store data
  useEffect(() => {
    async function fetchStore() {
      try {
        const { data, error } = await supabase
          .from('stores')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) throw error;
        setStore(data);
      } catch (error: any) {
        console.error("Error fetching store:", error);
        setError("Failed to load store information");
      } finally {
        setLoading(false);
      }
    }
    
    fetchStore();
  }, [id]);
  
  // Handle delete
  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    
    try {
      const response = await fetch('/api/stores/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ storeId: id }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete store');
      }
      
      // Navigate back to stores page after successful deletion
      router.push('/dashboard/stores');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting store:', error);
      setError('Failed to delete store. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">Loading store information...</div>
      </div>
    );
  }
  
  if (!store) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-500">Store not found</div>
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
        <h1 className="text-3xl font-bold">Delete Store</h1>
      </div>
      
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Confirm Store Deletion
          </CardTitle>
          <CardDescription className="text-red-600">
            This action cannot be undone. The store will be permanently deleted from the database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold">Store Information</h3>
            <p><span className="font-medium">Name:</span> {store.name}</p>
            <p><span className="font-medium">Address:</span> {store.address}</p>
            <p><span className="font-medium">Category:</span> {store.category}</p>
            <p><span className="font-medium">Status:</span> {store.status}</p>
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