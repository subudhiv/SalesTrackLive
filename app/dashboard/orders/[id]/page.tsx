"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Printer } from "lucide-react";
import React from "react";

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  cases: number;
  total: number;
  product_id: string;
  case_size?: number;
  [key: string]: any;
}

interface Order {
  id: string;
  store_name: string;
  orderdate?: string;
  createdat?: string;
  status: string;
  payment_status: string;
  payment_method: string;
  paymentMethod?: string;
  total?: number;
  totalamount?: number;
  subtotal?: number;
  tax?: number;
  gst?: number;
  discount?: number;
  customer_name?: string;
  customer_phone?: string;
  [key: string]: any;
}

export default function OrderDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create a consistent Supabase client
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    async function fetchOrderDetails() {
      setIsLoading(true);
      try {
        // Get the current user's ID from the session
        const { data: { session } } = await supabaseClient.auth.getSession();
        
        if (!session || !session.user) {
          console.error("No authenticated session found");
          throw new Error("You must be logged in to view order details");
        }
        
        const userId = session.user.id;
        console.log("Using authenticated user ID for order details:", userId);
        
        // Try to fetch from visits table first (this is where orders from visits are stored)
        const { data: visitData, error: visitError } = await supabaseClient
          .from('visits')
          .select('*, stores!visits_storeid_fkey(*)')
          .eq('id', id)
          .eq('admin_id', userId)
          .single();

        if (!visitError && visitData) {
          // Process visit data
          if (visitData.questionnaire_data) {
            // Parse the questionnaire data
            const questionnaire = typeof visitData.questionnaire_data === 'string'
              ? JSON.parse(visitData.questionnaire_data)
              : visitData.questionnaire_data;

            // Log the entire structure
            console.log("FULL QUESTIONNAIRE DATA:", JSON.stringify(questionnaire, null, 2));
            console.log("QUESTIONNAIRE ORDER:", questionnaire.order);
            
            if (questionnaire.order && questionnaire.order.items) {
              console.log("FIRST ITEM NAME:", questionnaire.order.items[0]?.name);
            }

            // Get order data from the questionnaire
            const orderData = questionnaire.order || {};
            
            // Extract store information from the join
            let storeName = "Unknown Store";
            let customerName = "Walk-in Customer";
            let customerPhone = "N/A";
            
            if (visitData.stores) {
              storeName = visitData.stores.name || "Unknown Store";
              customerName = visitData.stores.contactperson || "Walk-in Customer";
              customerPhone = visitData.stores.contactnumber || "N/A";
            } else if (visitData.storeid) {
              // Fallback to a separate query if needed
              const { data: storeData } = await supabaseClient
                .from('stores')
                .select('*')
                .eq('id', visitData.storeid)
                .single();
                
              if (storeData) {
                storeName = storeData.name || "Unknown Store";
                customerName = storeData.contactperson || "Walk-in Customer";
                customerPhone = storeData.contactnumber || "N/A";
              }
            }
            
            // Set order data with customer info
            setOrder({
              id: visitData.id,
              store_name: storeName,
              customer_name: customerName,
              customer_phone: customerPhone,
              orderdate: visitData.visitdate || visitData.createdat,
              status: "delivered",
              payment_status: "paid",
              payment_method: orderData.paymentMethod || "credit",
              total: orderData.total || 0,
              subtotal: 0, // Will calculate this from items
              ...orderData
            });
            
            // Process order items
            if (Array.isArray(orderData.items)) {
              console.log("Raw order items:", JSON.stringify(orderData.items, null, 2));
              
              // First, let's try to get product details from the database
              const processedItems = await Promise.all(orderData.items.map(async (item: any) => {
                // Try to get case_size from products table if we have product_id
                let caseSize = null;
                if (item.id) {
                  const { data: productData } = await supabaseClient
                    .from('products')
                    .select('case_size')
                    .eq('id', item.id)
                    .single();
                  
                  if (productData && productData.case_size) {
                    caseSize = productData.case_size;
                  }
                }
                
                // Make sure we're using the correct properties
                const itemPrice = parseFloat(item.sale_price) || parseFloat(item.price) || 0;
                const itemQuantity = parseInt(item.quantity) || 0;
                const itemCases = parseInt(item.cases) || 0;
                
                return {
                  id: item.id || `item-${Math.random()}`,
                  product_name: item.name || "Unknown Product", // Name directly from the item
                  quantity: itemQuantity,
                  unit_price: itemPrice,
                  cases: itemCases,
                  case_size: caseSize || parseInt(item.case_size) || 24, // Get from DB or item or default
                  total_units: itemQuantity,
                  total_case_value: itemCases * (caseSize || parseInt(item.case_size) || 24) * itemPrice,
                  total: (itemQuantity * itemPrice) || 0
                };
              }));
              
              setOrderItems(processedItems);
              
              // Calculate subtotal
              const subtotal = processedItems.reduce((sum: number, item: OrderItem) => {
                return sum + item.total + (item.total_case_value || 0);
              }, 0);
              
              setOrder(prev => prev ? {...prev, subtotal} : null);
            } else {
              setOrderItems([]);
            }
          }
        } else {
          // If not found in visits, try the orders table
          const { data: orderData, error: orderError } = await supabaseClient
            .from('orders')
            .select('*, stores:storeid(*)')
            .eq('id', id)
            .eq('admin_id', userId)
            .single();
          
          if (orderError) {
            console.error("Error fetching order:", orderError);
            return;
          }
          
          console.log("Order data from database:", orderData);
          
          // Extract store and customer information
          let storeName = "Unknown Store";
          let customerName = "N/A";
          let customerContact = "N/A";
          
          if (orderData.stores) {
            console.log("Store data:", orderData.stores);
            storeName = orderData.stores.name || "Unknown Store";
            customerName = orderData.stores.contactperson || "N/A";
            customerContact = orderData.stores.contactnumber || "N/A";
          }
          
          // Set order data with customer info
          setOrder({
            ...orderData,
            store_name: storeName,
            customer_name: customerName,
            customer_phone: customerContact
          });
          
          // Fetch order items with product_id
          const { data: items, error: itemsError } = await supabaseClient
            .from('order_items')
            .select('*, products(*)')
            .eq('order_id', id);
            
          if (itemsError) {
            console.error("Error fetching order items:", itemsError);
            return;
          }
          
          // Now fetch product names for each order item
          const processedItems = await Promise.all((items || []).map(async (item) => {
            // Get product details from the join
            const product = item.products || {};
            
            const caseSize = product?.case_size || 24;
            
            return {
              ...item,
              product_name: product?.name || 'Unknown Product',
              case_size: caseSize,
              total_units: item.quantity || 0,
              total_case_value: (item.cases || 0) * caseSize * (item.unit_price || 0),
              total: (item.quantity || 0) * (item.unit_price || 0)
            };
          }));
          
          setOrderItems(processedItems);
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchOrderDetails();
  }, [id, supabaseClient]);
  
  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString();
  };
  
  const calculateTotal = (): number => {
    return orderItems.reduce((sum: number, item: OrderItem) => {
      return sum + item.total + (item.total_case_value || 0);
    }, 0);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <h2 className="text-2xl font-bold mb-2">Order Not Found</h2>
        <p className="text-muted-foreground mb-4">The order you're looking for doesn't exist or you don't have permission to view it.</p>
        <Button onClick={() => router.push('/dashboard/orders')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Orders
        </Button>
      </div>
    );
  }
  
  // Calculate the total
  const total = orderItems.reduce((sum, item) => {
    // Use the calculated total from the item
    return sum + (item.total || 0) + (item.total_case_value || 0);
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="icon" onClick={() => router.push('/dashboard/orders')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Order Details</h1>
        </div>
        <div>
          <Button 
            variant="outline"
            onClick={() => router.push(`/dashboard/bills`)}
          >
            <Printer className="mr-2 h-4 w-4" /> View Bills
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Order Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>Order Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
              <div>
              <h3 className="text-sm font-medium text-gray-500">Order ID</h3>
              <p>{order.id}</p>
              </div>
              <div>
              <h3 className="text-sm font-medium text-gray-500">Date</h3>
              <p>{formatDate(order.orderdate || order.createdat)}</p>
              </div>
              <div>
              <h3 className="text-sm font-medium text-gray-500">Status</h3>
              <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                order.status === 'delivered' 
                  ? 'bg-green-100 text-green-800' 
                  : order.status === 'processing' 
                  ? 'bg-blue-100 text-blue-800'
                  : order.status === 'cancelled'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {order.status}
                </div>
              </div>
              <div>
              <h3 className="text-sm font-medium text-gray-500">Payment Status</h3>
              <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                order.payment_status === 'paid' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {order.payment_status || 'unpaid'}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Payment Method</h3>
              <p>{order.payment_method || order.paymentMethod || 'Cash'}</p>
            </div>
          </CardContent>
        </Card>

        {/* Store & Customer Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>Store & Customer Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Store</h3>
              <p>{order.store_name}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Customer</h3>
              <p>{order.customer_name || "N/A"}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Contact</h3>
              <p>{order.customer_phone || "N/A"}</p>
            </div>
          </CardContent>
        </Card>

        {/* Order Items Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Order Items</CardTitle>
          </CardHeader>
          <CardContent>
            {orderItems.length === 0 ? (
              <div className="text-center py-8 border rounded-lg">
                <p className="text-muted-foreground text-lg">No items found for this order.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="py-2 px-4 text-left font-medium">Product</th>
                      <th className="py-2 px-4 text-center font-medium">Type</th>
                      <th className="py-2 px-4 text-right font-medium">Quantity</th>
                      <th className="py-2 px-4 text-right font-medium">Price/Unit</th>
                      <th className="py-2 px-4 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderItems.map((item, index) => (
                      <React.Fragment key={`item-${item.id || index}`}>
                        {/* Units row */}
                        {item.quantity > 0 && (
                          <tr key={`${item.id || index}-unit`} className="border-b">
                            <td className="py-2 px-4">{item.product_name}</td>
                            <td className="py-2 px-4 text-center">Units</td>
                            <td className="py-2 px-4 text-right">{item.quantity}</td>
                            <td className="py-2 px-4 text-right">₹{(item.unit_price || item.price || 0).toFixed(2)}</td>
                            <td className="py-2 px-4 text-right">₹{item.total?.toFixed(2) || "0.00"}</td>
                          </tr>
                        )}
                        
                        {/* Cases row */}
                        {item.cases > 0 && (
                          <tr key={`${item.id || index}-case`} className="border-b">
                            <td className="py-2 px-4">{item.product_name}</td>
                            <td className="py-2 px-4 text-center">Cases</td>
                            <td className="py-2 px-4 text-right">{item.cases} (×{item.case_size})</td>
                            <td className="py-2 px-4 text-right">₹{(item.unit_price || item.price || 0).toFixed(2)}</td>
                            <td className="py-2 px-4 text-right">₹{item.total_case_value?.toFixed(2) || "0.00"}</td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t">
                      <td colSpan={4} className="py-2 px-4 text-right font-medium">Subtotal</td>
                      <td className="py-2 px-4 text-right font-medium">₹{(order.subtotal || calculateTotal()).toFixed(2)}</td>
                    </tr>
                    {((order.tax && order.tax > 0) || (order.gst && order.gst > 0)) && (
                      <tr>
                        <td colSpan={4} className="py-2 px-4 text-right font-medium">Tax</td>
                        <td className="py-2 px-4 text-right font-medium">₹{(order.tax || order.gst || 0).toFixed(2)}</td>
                      </tr>
                    )}
                    {order.discount && order.discount > 0 && (
                      <tr>
                        <td colSpan={4} className="py-2 px-4 text-right font-medium">Discount</td>
                        <td className="py-2 px-4 text-right font-medium">-₹{order.discount.toFixed(2)}</td>
                      </tr>
                    )}
                    <tr className="bg-muted/50">
                      <td colSpan={4} className="py-2 px-4 text-right font-bold">Total</td>
                      <td className="py-2 px-4 text-right font-bold">₹{total.toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Information Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Payment Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                <p className="text-lg font-medium">{order.payment_method || order.paymentMethod || "Credit"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Payment Status</p>
                <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  order.payment_status === "paid" ? "bg-green-100 text-green-800" : 
                  order.payment_status === "pending" ? "bg-yellow-100 text-yellow-800" :
                  "bg-yellow-100 text-yellow-800"
                }`}>
                  {order.payment_status === "paid" ? order.payment_status : "pending"}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Amount</p>
                <p className="text-lg font-medium font-bold">₹{total.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 