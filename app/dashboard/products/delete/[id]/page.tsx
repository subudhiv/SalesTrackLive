"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, Trash2 } from "lucide-react";

export default function DeleteProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch product data
  useEffect(() => {
    async function fetchProduct() {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) throw error;
        setProduct(data);
      } catch (error: any) {
        console.error("Error fetching product:", error);
        setError("Failed to load product information");
      } finally {
        setLoading(false);
      }
    }
    
    fetchProduct();
  }, [id]);
  
  // Handle delete
  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    
    try {
      const response = await fetch('/api/products/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ productId: id }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete product');
      }
      
      // Navigate back to products page after successful deletion
      router.push('/dashboard/products');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting product:', error);
      setError('Failed to delete product. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">Loading product information...</div>
      </div>
    );
  }
  
  if (!product) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-500">Product not found</div>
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
        <h1 className="text-3xl font-bold">Delete Product</h1>
      </div>
      
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Confirm Product Deletion
          </CardTitle>
          <CardDescription className="text-red-600">
            This action cannot be undone. The product will be permanently deleted from the database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            {product.image && (
              <img 
                src={product.image} 
                alt={product.name} 
                className="h-20 w-20 object-cover rounded-md"
              />
            )}
            <div>
              <h3 className="font-semibold text-lg">{product.name}</h3>
              <p className="text-sm text-gray-600">
                {product.category || 'No category'} • MRP: ₹{product.mrp?.toFixed(2) || '0.00'}
              </p>
              {product.sku && (
                <p className="text-sm text-gray-500">SKU: {product.sku}</p>
              )}
            </div>
          </div>
          
          <div className="text-sm text-red-700 mt-4">
            <p>Warning: Deleting this product will also:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Remove it from all inventory records</li>
              <li>Remove it from order history (the orders will remain but without this product)</li>
              <li>Remove it from any merchandiser visit reports</li>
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