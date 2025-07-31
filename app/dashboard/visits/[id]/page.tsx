"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Calendar, User, Clock, MapPin, ShoppingBag, ClipboardList } from "lucide-react";


export default function VisitDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [visit, setVisit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Create a consistent Supabase client
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  useEffect(() => {
    async function fetchVisitDetails() {
      setLoading(true);
      setError(null);
      
      try {
        console.log("Fetching visit with ID:", id);
        
        // Get the current user's ID from the session
        const { data: { session } } = await supabaseClient.auth.getSession();
        
        if (!session || !session.user) {
          console.error("No authenticated session found");
          throw new Error("You must be logged in to view visit details");
        }
        
        const userId = session.user.id;
        console.log("Using authenticated user ID for visit details:", userId);
        
        // Fetch visit with store details
        const { data: visitData, error: visitError } = await supabaseClient
          .from('visits')
          .select(`
            *,
            stores:storeid (
              id,
              name,
              address,
              city,
              state,
              contactperson,
              contactnumber,
              store_gst
            )
          `)
          .eq('id', id)
          .eq('admin_id', userId)
          .single();
        
        if (visitError) {
          console.error("Error fetching visit:", visitError);
          throw visitError;
        }
        
        if (!visitData) {
          throw new Error("Visit not found");
        }
        
        console.log("Visit data:", visitData);
        
        // If we have merchandiserid, fetch merchandiser details
        if (visitData.merchandiserid) {
          const { data: merchandiserData, error: merchandiserError } = await supabaseClient
            .from('profiles')
            .select('id, fullname, email, phone')
            .eq('id', visitData.merchandiserid)
            .single();
          
          if (!merchandiserError && merchandiserData) {
            visitData.merchandiser = merchandiserData;
          }
        }
        
        // Parse questionnaire_data if it exists
        if (visitData.questionnaire_data) {
          try {
            if (typeof visitData.questionnaire_data === 'string') {
              visitData.questionnaire_data = JSON.parse(visitData.questionnaire_data);
            }
            
            // Log the questionnaire data to debug
            console.log("Questionnaire data:", JSON.stringify(visitData.questionnaire_data, null, 2));
            
            // If there's order data, log it specifically
            if (visitData.questionnaire_data.order) {
              console.log("Order data:", JSON.stringify(visitData.questionnaire_data.order, null, 2));
              
              // Log the items and their sale_price values
              if (visitData.questionnaire_data.order.items && visitData.questionnaire_data.order.items.length > 0) {
                console.log("Order items:", visitData.questionnaire_data.order.items);
                visitData.questionnaire_data.order.items.forEach((item: any, index: number) => {
                  console.log(`Item ${index} - name: ${item.name}, sale_price: ${item.sale_price}, quantity: ${item.quantity}`);
                });
              }
            }
          } catch (e) {
            console.error("Error parsing questionnaire data:", e);
          }
        }
        
        setVisit(visitData);
      } catch (error: any) {
        console.error('Error fetching visit details:', error);
        setError('Failed to load visit details. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchVisitDetails();
    }
  }, [id, supabaseClient]);
  
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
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
    return <div className="p-6 text-center">Loading visit details...</div>;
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
  
  if (!visit) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded">
          Visit not found.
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
  
  // Extract order data if it exists
  const orderData = visit.questionnaire_data?.order || {};
  const orderItems = orderData.items || [];
  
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
            <h1 className="text-3xl font-bold">Visit Details</h1>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(visit.visitdate)}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => router.push(`/dashboard/orders/bill/${visit.id}`)}
          >
            View Bill
          </Button>
          <Button 
            variant="outline"
            className="text-destructive hover:bg-destructive/10"
            onClick={() => router.push(`/dashboard/visits/delete/${visit.id}`)}
          >
            Delete Visit
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Visit Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Status</h3>
              <div className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                visit.status === 'completed' 
                  ? 'bg-green-100 text-green-800' 
                  : visit.status === 'in-progress' 
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {visit.status || 'Pending'}
              </div>
            </div>
            
            <div>
              <h3 className="text-sm font-medium text-gray-500">Visit Type</h3>
              <p>{visit.visittype || 'Regular'}</p>
            </div>
            
            <div>
              <h3 className="text-sm font-medium text-gray-500">Check-in Time</h3>
              <p>{visit.checkintime ? formatTime(visit.checkintime) : 'Not checked in'}</p>
            </div>
            
            <div>
              <h3 className="text-sm font-medium text-gray-500">Check-out Time</h3>
              <p>{visit.checkouttime ? formatTime(visit.checkouttime) : 'Not checked out'}</p>
            </div>
            
            {visit.merchandiser && (
              <div>
                <h3 className="text-sm font-medium text-gray-500">Merchandiser</h3>
                <div className="flex items-center gap-2 mt-1">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <p>{visit.merchandiser.fullname || visit.merchandiser.email}</p>
                </div>
              </div>
            )}
            
            <div>
              <h3 className="text-sm font-medium text-gray-500">Notes</h3>
              <p className="text-sm">{visit.notes || 'No notes'}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Store Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {visit.stores ? (
              <>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Store Name</h3>
                  <p className="font-medium">{visit.stores.name}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Address</h3>
                  <div className="flex items-start gap-2 mt-1">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <p>{visit.stores.address || 'No address'}<br />
                    {visit.stores.city}{visit.stores.state ? `, ${visit.stores.state}` : ''}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Contact Person</h3>
                    <p>{visit.stores.contactperson || 'Not specified'}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Contact Number</h3>
                    <p>{visit.stores.contactnumber || 'Not specified'}</p>
                  </div>
                </div>
                
                {visit.stores.store_gst && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">GST Number</h3>
                    <p>{visit.stores.store_gst}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Store information not available</p>
            )}
          </CardContent>
        </Card>
        
        {orderItems.length > 0 && (
          <Card className="md:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Order Information</CardTitle>
              <Button 
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/orders/bill/${visit.id}`)}
              >
                View Bill
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-3 px-4 text-left font-medium">Product</th>
                      <th className="py-3 px-4 text-center font-medium">Quantity</th>
                      <th className="py-3 px-4 text-right font-medium">Price</th>
                      <th className="py-3 px-4 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderItems.map((item: any, index: number) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">{item.name}</td>
                        <td className="py-3 px-4 text-center">{item.quantity}</td>
                        <td className="py-3 px-4 text-right">₹{Number(item.sale_price).toFixed(2)}</td>
                        <td className="py-3 px-4 text-right">₹{(Number(item.sale_price) * Number(item.quantity)).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-medium">
                      <td colSpan={3} className="py-3 px-4 text-right">Total:</td>
                      <td className="py-3 px-4 text-right">
                        ₹{orderItems.reduce((sum: number, item: any) => 
                          sum + (Number(item.sale_price) * Number(item.quantity)), 0).toFixed(2)
                        }
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
} 