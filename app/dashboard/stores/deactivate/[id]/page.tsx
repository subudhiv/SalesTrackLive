"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Store, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function DeactivateStorePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [store, setStore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchStore() {
      setLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('stores')
          .select('name, address, city, state, status')
          .eq('id', id)
          .single();
        
        if (error) {
          throw error;
        }
        
        setStore(data);
      } catch (error: any) {
        console.error('Error fetching store:', error);
        setError('Failed to load store. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchStore();
    }
  }, [id]);
  
  const handleDeactivate = async () => {
    setProcessing(true);
    setError(null);
    
    try {
      const { error } = await supabase
        .from('stores')
        .update({
          status: 'inactive',
          updatedat: new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) {
        throw error;
      }
      
      // Navigate back to stores page after successful deactivation
      router.push('/dashboard/stores');
      router.refresh();
    } catch (error: any) {
      console.error('Error deactivating store:', error);
      setError('Failed to deactivate store. Please try again.');
      setProcessing(false);
    }
  };
  
  if (loading) {
    return <div className="p-6 text-center">Loading store information...</div>;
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
  
  // If store is already inactive, show a message
  if (store.status === 'inactive') {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Deactivate Store</h1>
        </div>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-center p-6">
              <Store className="h-12 w-12 text-gray-400 mb-4" />
              <h2 className="text-xl font-semibold mb-2">
                This store is already inactive
              </h2>
              <p className="text-gray-500 mb-6">
                {store.name} located at {store.address}, {store.city}, {store.state} is already set as inactive.
              </p>
              
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => router.push(`/dashboard/stores/view/${id}`)}
                >
                  View Store Details
                </Button>
                <Button 
                  onClick={() => router.push('/dashboard/stores')}
                >
                  Return to Stores
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <Button 
          variant="outline" 
          size="icon"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold">Deactivate Store</h1>
      </div>
      
      <Card className="border-red-200">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center text-center p-6">
            <div className="bg-red-100 p-3 rounded-full mb-4">
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
            
            <h2 className="text-xl font-semibold mb-2">
              Are you sure you want to deactivate this store?
            </h2>
            
            <div className="bg-gray-50 rounded-md p-4 my-4 text-left">
              <p className="font-semibold">{store.name}</p>
              <p className="text-gray-600">{store.address}</p>
              <p className="text-gray-600">{store.city}, {store.state}</p>
            </div>
            
            <p className="text-gray-500 mb-6">
              This store will be marked as inactive and will not appear in active store listings.
              This action can be reversed later by editing the store and setting it as active.
            </p>
            
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={() => router.back()}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={handleDeactivate}
                disabled={processing}
              >
                {processing ? "Processing..." : "Deactivate Store"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 