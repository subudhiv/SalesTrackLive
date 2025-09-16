"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  Printer, 
  Download, 
  Calendar,
  User,
  Phone,
  MapPin,
  Building,
  FileText,
  DollarSign,
  CreditCard,
  Clock,
  CheckCircle,
  AlertCircle
} from "lucide-react";

interface BillItem {
  name?: string;
  product_name?: string;
  quantity: number;
  unit_price?: number;
  sale_price: number;
  total?: number;
}

interface BillItemsData {
  items: BillItem[];
  total?: number;
  paymentMethod?: string;
  discount?: number;
}

interface CompanyDetails {
  name: string;
  logo: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
  email: string;
  website: string;
  gst: string;
  state_code: string;
  bank_name: string;
  bank_account: string;
  bank_ifsc: string;
}

interface Bill {
  id: string;
  bill_number: string;
  order_id: string;
  order_type: 'visit_order' | 'direct_order';
  store_name: string;
  customer_name: string;
  customer_phone: string;
  store_address: string;
  store_gst: string;
  store_city: string;
  store_state: string;
  bill_date: string;
  due_date: string;
  subtotal: number;
  discount: number;
  cgst_amount: number;
  sgst_amount: number;
  total_gst: number;
  total_amount: number;
  payment_status: 'pending' | 'paid' | 'overdue';
  payment_method: string;
  notes: string;
  bill_items: BillItemsData | BillItem[] | any;
  company_details: CompanyDetails;
  created_at: string;
  admin_id: string;
}

export default function BillDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [bill, setBill] = useState<Bill | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    async function fetchBillDetails() {
      setIsLoading(true);
      try {
        console.log("Fetching bill details for ID:", id);
        console.log("User ID:", user?.id);
        
        if (!user?.id) {
          console.error("No authenticated user found");
          throw new Error("You must be logged in to view bill details");
        }
        
        // First try to find by bill ID
        console.log("Searching for bill by ID:", id);
        let { data, error } = await supabaseClient
          .from('bills')
          .select('*')
          .eq('id', id)
          .eq('admin_id', user.id)
          .single();
        
        console.log("Search by ID result:", { data, error });
        
        // If not found by bill ID, try to find by order_id
        if (error && error.code === 'PGRST116') {
          console.log("Bill not found by ID, trying to find by order_id:", id);
          const { data: billByOrderId, error: orderError } = await supabaseClient
            .from('bills')
            .select('*')
            .eq('order_id', id)
            .eq('admin_id', user.id)
            .single();
          
          console.log("Search by order_id result:", { billByOrderId, orderError });
          
          if (orderError) {
            console.error("Error fetching bill by order_id:", orderError);
            throw new Error(`Bill not found for order ID: ${id}`);
          }
          
          data = billByOrderId;
          error = null;
        }
        
        if (error) {
          console.error("Error fetching bill:", error);
          throw new Error(`Error fetching bill: ${error.message}`);
        }
        
        if (!data) {
          throw new Error("Bill not found");
        }
        
        console.log("Bill data:", data);
        
        // Parse JSONB data if it's a string
        if (data.bill_items && typeof data.bill_items === 'string') {
          try {
            data.bill_items = JSON.parse(data.bill_items);
            console.log("Parsed bill_items:", data.bill_items);
          } catch (error) {
            console.error("Error parsing bill_items:", error);
            data.bill_items = [];
          }
        }
        
        if (data.company_details && typeof data.company_details === 'string') {
          try {
            data.company_details = JSON.parse(data.company_details);
            console.log("Parsed company_details:", data.company_details);
          } catch (error) {
            console.error("Error parsing company_details:", error);
            data.company_details = {};
          }
        }
        
        setBill(data);
      } catch (error) {
        console.error("Error fetching bill details:", error);
      } finally {
        setIsLoading(false);
      }
    }
    
    if (id && user) {
      fetchBillDetails();
    }
  }, [id, user, supabaseClient]);

  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A";
    try {
      const date = parseISO(dateString);
      return format(date, 'dd/MM/yyyy');
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'overdue':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <h2 className="text-2xl font-bold mb-2">Bill Not Found</h2>
        <p className="text-muted-foreground mb-4">
          No bill was found for this order. Bills are automatically generated when orders are created.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => router.push('/dashboard/bills')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Bills
          </Button>
          <Button onClick={() => router.push('/dashboard/orders')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Orders
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="icon" onClick={() => router.push('/dashboard/bills')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Bill Details</h1>
            <p className="text-muted-foreground">View complete bill information</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => router.push(`/dashboard/bills/print/${bill.id}`)}
          >
            <Printer className="mr-2 h-4 w-4" /> Print Bill
          </Button>
          <Button 
            variant="outline"
            onClick={() => router.push(`/dashboard/bills/print/${bill.id}`)}
          >
            <Download className="mr-2 h-4 w-4" /> Download PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Bill Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Bill Header */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-2xl">{bill.bill_number}</CardTitle>
                  <CardDescription>
                    {bill.order_type === 'visit_order' ? 'Visit Order' : 'Direct Order'} • {formatDate(bill.bill_date)}
                  </CardDescription>
                </div>
                <Badge className={`${getStatusClass(bill.payment_status)}`}>
                  {getStatusIcon(bill.payment_status)}
                  <span className="ml-1 capitalize">{bill.payment_status}</span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Bill Date</label>
                  <p className="flex items-center mt-1">
                    <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                    {formatDate(bill.bill_date)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Due Date</label>
                  <p className="flex items-center mt-1">
                    <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                    {formatDate(bill.due_date)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Payment Method</label>
                  <p className="flex items-center mt-1">
                    <CreditCard className="h-4 w-4 mr-2 text-muted-foreground" />
                    {bill.payment_method || 'Not specified'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Order Type</label>
                  <p className="flex items-center mt-1">
                    <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                    {bill.order_type === 'visit_order' ? 'Visit Order' : 'Direct Order'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Customer Name</label>
                  <p className="font-medium">{bill.customer_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
                  <p className="flex items-center">
                    <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
                    {bill.customer_phone}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Store Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Building className="h-5 w-5 mr-2" />
                Store Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Store Name</label>
                <p className="font-medium">{bill.store_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Address</label>
                <p className="flex items-start">
                  <MapPin className="h-4 w-4 mr-2 mt-0.5 text-muted-foreground" />
                  {bill.store_address}, {bill.store_city}, {bill.store_state}
                </p>
              </div>
              {bill.store_gst && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">GST Number</label>
                  <p>{bill.store_gst}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bill Items */}
          <Card>
            <CardHeader>
              <CardTitle>Bill Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {bill.bill_items && (bill.bill_items.items || Array.isArray(bill.bill_items)) && (bill.bill_items.items?.length > 0 || bill.bill_items.length > 0) ? (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-3 font-medium">Product</th>
                          <th className="text-center p-3 font-medium">Quantity</th>
                          <th className="text-right p-3 font-medium">MRP</th>
                          <th className="text-right p-3 font-medium">Sale Price</th>
                          <th className="text-right p-3 font-medium">Discount</th>
                          <th className="text-right p-3 font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(bill.bill_items.items || bill.bill_items).map((item: any, index: number) => {
                          const mrp = Number(item.mrp || 0);
                          const salePrice = Number(item.sale_price || item.sale_price_text || 0);
                          const discount = Number(item.discount || 0);
                          const quantity = Number(item.quantity || 0);
                          
                          // Business Logic: Discount is applied on Sale Price, not MRP
                          // If no sale_price provided, use MRP as base
                          const basePrice = salePrice || mrp;
                          const discountAmount = (basePrice * discount) / 100;
                          const finalPrice = basePrice - discountAmount;
                          const total = finalPrice * quantity;
                          
                          return (
                            <tr key={index} className="border-t">
                              <td className="p-3">{item.name || item.product_name || 'Product'}</td>
                              <td className="p-3 text-center">{quantity}</td>
                              <td className="p-3 text-right">₹{mrp.toFixed(2)}</td>
                              <td className="p-3 text-right">₹{basePrice.toFixed(2)}</td>
                              <td className="p-3 text-right">{discount}%</td>
                              <td className="p-3 text-right font-medium">₹{total.toFixed(2)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div>
                    <p className="text-muted-foreground text-center py-4">No items found</p>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm text-blue-600">Debug: Show bill_items data</summary>
                      <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                        {JSON.stringify(bill.bill_items, null, 2)}
                      </pre>
                    </details>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Amount Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Amount Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal:</span>
                <span>₹{Number(bill.subtotal).toFixed(2)}</span>
              </div>
              {bill.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Discount:</span>
                  <span className="text-green-600">-₹{Number(bill.discount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">CGST (9%):</span>
                <span>₹{Number(bill.cgst_amount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">SGST (9%):</span>
                <span>₹{Number(bill.sgst_amount).toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total Amount:</span>
                <span>₹{Number(bill.total_amount).toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Company Information */}
          {bill.company_details && (
            <Card>
              <CardHeader>
                <CardTitle>Company Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Company Name</label>
                  <p className="font-medium">{bill.company_details.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Address</label>
                  <p className="text-sm">{bill.company_details.address}</p>
                  <p className="text-sm">{bill.company_details.city}, {bill.company_details.state} {bill.company_details.postal_code}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Contact</label>
                  <p className="text-sm">{bill.company_details.phone}</p>
                  <p className="text-sm">{bill.company_details.email}</p>
                </div>
                {bill.company_details.gst && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">GST Number</label>
                    <p className="text-sm">{bill.company_details.gst}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Notes */}
          {bill.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{bill.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
} 