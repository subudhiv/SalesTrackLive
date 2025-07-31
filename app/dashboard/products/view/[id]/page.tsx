"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createBrowserClient } from '@supabase/ssr';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Edit, Package, Box, IndianRupee } from "lucide-react";

export default function ViewProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchProduct() {
      setLoading(true);
      setError(null);
      
      try {
        // Create a fresh Supabase client with the current session
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) {
          console.error('Supabase error:', error);
          throw new Error(error.message);
        }
        
        if (!data) {
          throw new Error('Product not found');
        }
        
        setProduct(data);
      } catch (error: any) {
        console.error('Error fetching product:', error);
        setError(error.message || 'Failed to load product. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchProduct();
    }
  }, [id]);
  
  if (loading) {
    return <div className="p-6 text-center">Loading product information...</div>;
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
  
  if (!product) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded">
          Product not found.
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
          <h1 className="text-3xl font-bold">Product Details</h1>
        </div>
        <Button 
          onClick={() => router.push(`/dashboard/products/edit/${id}`)}
        >
          <Edit className="mr-2 h-4 w-4" />
          Edit Product
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Product Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 bg-gray-100 rounded-md overflow-hidden">
                {product.image ? (
                  <img 
                    src={product.image} 
                    alt={product.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="h-8 w-8 text-gray-400" />
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-semibold">{product.name}</h2>
                <div className="text-sm text-muted-foreground">{product.category || 'Uncategorized'}</div>
                <div className="mt-2 space-x-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    product.is_active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {product.is_active ? 'Active' : 'Inactive'}
                  </span>
                  
                  {product.sku && (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
                      SKU: {product.sku}
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="pt-4">
              <h3 className="font-medium mb-2">Description</h3>
              <p className="text-gray-700">
                {product.description || 'No description provided.'}
              </p>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-medium mb-2">Additional Information</h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                <div>
                  <dt className="text-sm text-gray-500">Created</dt>
                  <dd>{new Date(product.createdat).toLocaleDateString()}</dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500">Last Updated</dt>
                  <dd>{new Date(product.updatedat).toLocaleDateString()}</dd>
                </div>
                {product.barcode && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-gray-500">Barcode</dt>
                    <dd>{product.barcode}</dd>
                  </div>
                )}
              </dl>
            </div>
          </CardContent>
        </Card>
        
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm text-gray-500">Base Price (Per Unit)</div>
                  <div className="text-2xl font-bold">₹{product.price?.toFixed(2)}</div>
                </div>
                <IndianRupee className="h-8 w-8 text-green-500" />
              </div>
              
              <div className="space-y-2 border-t pt-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm">Max Discount</div>
                  <div>{product.max_discount || 0}%</div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm">Min. Price After Discount</div>
                  <div>₹{((product.price || 0) * (1 - (product.max_discount || 0) / 100)).toFixed(2)}</div>
                </div>
                <div className="flex items-center justify-between mt-2 border-t pt-2">
                  <div className="text-sm font-semibold">Case Price (x{product.case_size || 0})</div>
                  <div className="font-semibold">₹{((product.price || 0) * (product.case_size || 0)).toFixed(2)}</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Case Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-sm text-gray-500">Units Per Case</div>
                  <div className="text-2xl font-bold">{product.case_size || 0}</div>
                </div>
                <Box className="h-8 w-8 text-blue-500" />
              </div>
              
              <div className="mt-4 text-sm text-gray-700">
                <p>One case contains {product.case_size || 0} units of this product.</p>
                {product.case_size > 0 && (
                  <p className="mt-2">
                    <span className="font-semibold">Total case value:</span> ₹{((product.price || 0) * (product.case_size || 0)).toFixed(2)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 