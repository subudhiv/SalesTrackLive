"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from '@supabase/ssr';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Package } from "lucide-react";

interface InventoryDetails {
  id: string;
  product_id: string;
  total_quantity: number;
  batch_number: string;
  expiry_date: string;
  notes: string;
  createdat: string;
  product: {
    name: string;
    category: string;
    sku: string;
    image: string;
  };
}

export default function InventoryTrackPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [inventory, setInventory] = useState<InventoryDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchInventoryDetails() {
      setLoading(true);
      setError(null);

      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const { data, error } = await supabase
          .from('product_inventory')
          .select(`
            *,
            product:products (
              name,
              category,
              sku,
              image
            )
          `)
          .eq('id', id)
          .single();

        if (error) {
          throw new Error(error.message);
        }

        if (!data) {
          throw new Error('Inventory not found');
        }

        setInventory(data as InventoryDetails);
      } catch (err: any) {
        console.error('Error fetching inventory details:', err);
        setError(err.message || 'Failed to load inventory details');
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchInventoryDetails();
    }
  }, [id]);

  if (loading) {
    return <div className="p-6 text-center">Loading inventory details...</div>;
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

  if (!inventory) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded">
          Inventory not found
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
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Inventory Details</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Product Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 bg-gray-100 rounded-md overflow-hidden">
                {inventory.product?.image ? (
                  <img 
                    src={inventory.product.image} 
                    alt={inventory.product.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="h-8 w-8 text-gray-400" />
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-semibold">{inventory.product?.name}</h2>
                <div className="text-sm text-muted-foreground">
                  {inventory.product?.category || 'Uncategorized'}
                </div>
                {inventory.product?.sku && (
                  <div className="mt-2">
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
                      SKU: {inventory.product.sku}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inventory Information</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Batch Number</dt>
                <dd className="mt-1 text-lg">{inventory.batch_number || '-'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Stock Quantity</dt>
                <dd className="mt-1 text-lg font-semibold">{inventory.total_quantity}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Expiry Date</dt>
                <dd className="mt-1 text-lg">
                  {inventory.expiry_date 
                    ? new Date(inventory.expiry_date).toLocaleDateString()
                    : '-'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Added On</dt>
                <dd className="mt-1 text-lg">
                  {new Date(inventory.createdat).toLocaleDateString()}
                </dd>
              </div>
              {inventory.notes && (
                <div className="col-span-full">
                  <dt className="text-sm font-medium text-gray-500">Notes</dt>
                  <dd className="mt-1 text-lg">{inventory.notes}</dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 