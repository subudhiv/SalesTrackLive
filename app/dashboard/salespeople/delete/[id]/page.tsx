"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, Trash2, User } from "lucide-react";

export default function DeleteMerchandiserPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [merchandiser, setMerchandiser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch merchandiser data
  useEffect(() => {
    async function fetchMerchandiser() {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) throw error;
        setMerchandiser(data);
      } catch (error: any) {
        console.error("Error fetching merchandiser:", error);
        setError("Failed to load merchandiser information");
      } finally {
        setLoading(false);
      }
    }
    
    fetchMerchandiser();
  }, [id]);
  
  // Handle delete
  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    
    try {
      const response = await fetch('/api/merchandiser/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ merchandiserId: id }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete merchandiser');
      }
      
      // Navigate back to salespeople page after successful deletion
      router.push('/dashboard/salespeople');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting merchandiser:', error);
      setError('Failed to delete merchandiser. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">Loading merchandiser information...</div>
      </div>
    );
  }
  
  if (!merchandiser) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-500">Merchandiser not found</div>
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
        <h1 className="text-3xl font-bold">Delete Merchandiser</h1>
      </div>
      
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Confirm Merchandiser Deletion
          </CardTitle>
          <CardDescription className="text-red-600">
            This action cannot be undone. The merchandiser will be permanently deleted from the database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
              <User className="h-8 w-8" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{merchandiser.fullname}</h3>
              <p className="text-sm text-gray-600">{merchandiser.email}</p>
              {merchandiser.phone && (
                <p className="text-sm text-gray-500">Phone: {merchandiser.phone}</p>
              )}
              {merchandiser.region && (
                <p className="text-sm text-gray-500">Region: {merchandiser.region}</p>
              )}
            </div>
          </div>
          
          <div className="text-sm text-red-700 mt-4">
            <p>Warning: Deleting this merchandiser will also:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Remove them from all assigned visits</li>
              <li>Remove their access to the mobile application</li>
              <li>Delete their visit history and reports</li>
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