"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, Trash2, Calendar, Store, IndianRupee } from "lucide-react";

export default function DeleteOrderPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [order, setOrder] = useState<any>(null);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch order data
  useEffect(() => {
    async function fetchOrder() {
      try {
        // Fetch order details
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .select('*')
          .eq('id', id)
          .single();
        
        if (orderError) throw orderError;
        setOrder(orderData);
        
        // Fetch order items
        const { data: itemsData, error: itemsError } = await supabase
          .from('order_items')
          .select(`
            *,
            products:productid (
              name
            )
          `)
          .eq('orderid', id);
        
        if (itemsError) throw itemsError;
        setOrderItems(itemsData || []);
      } catch (error: any) {
        console.error("Error fetching order:", error);
        setError("Failed to load order information");
      } finally {
        setLoading(false);
      }
    }
    
    fetchOrder();
  }, [id]);
  
  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };
  
  // Handle delete
  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    
    try {
      const response = await fetch('/api/orders/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId: id }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete order');
      }
      
      // Navigate back to orders page after successful deletion
      router.push('/dashboard/orders');
      router.refresh();
    } catch (error: any) {
      console.error('Error deleting order:', error);
      setError('Failed to delete order. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">Loading order information...</div>
      </div>
    );
  }
  
  if (!order) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-500">Order not found</div>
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
        <h1 className="text-3xl font-bold">Delete Order</h1>
      </div>
      
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Confirm Order Deletion
          </CardTitle>
          <CardDescription className="text-red-600">
            This action cannot be undone. The order and all associated items will be permanently deleted.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold">Order Details</h3>
            <div className="mt-2 space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span>Order Date: {formatDate(order.createdat)}</span>
              </div>
              
              <div className="flex items-start gap-2">
                <Store className="h-4 w-4 text-gray-500 mt-0.5" />
                <div>
                  <p className="font-medium">{order.store_name || 'Unknown Store'}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-gray-500" />
                <span>Total Amount: ₹{order.totalamount?.toFixed(2) || '0.00'}</span>
              </div>
              
              <div>
                <span className="font-medium">Status:</span> {order.status || 'Unknown'}
              </div>
              
              <div>
                <span className="font-medium">Payment Status:</span> {order.payment_status || 'Unknown'}
              </div>
            </div>
          </div>
          
          {orderItems.length > 0 && (
            <div>
              <h3 className="font-semibold">Order Items ({orderItems.length})</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {orderItems.map((item, index) => (
                  <li key={item.id || index}>
                    {item.products?.name || 'Unknown Product'} - {item.quantity} units
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          <div className="text-sm text-red-700 mt-4">
            <p>Warning: Deleting this order will also:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Remove all order items associated with this order</li>
              <li>Delete payment records associated with this order</li>
              <li>Remove this order from sales reports</li>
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