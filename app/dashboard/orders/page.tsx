"use client";

import { useState, useEffect } from "react";

import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  MoreHorizontal, 
  Search,
  CheckCircle2, 
  Clock, 
  Truck,
  AlertCircle,
  Calendar as CalendarIcon,
  CreditCard,
  DollarSign,
  XCircle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DateRange } from "react-day-picker";
import { format, isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import Link from "next/link";

function getStatusIcon(status: string) {
  switch (status) {
    case "completed":
    case "delivered":
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case "pending":
      return <Clock className="h-4 w-4 text-yellow-500" />;
    case "confirmed":
      return <Clock className="h-4 w-4 text-blue-500" />;
    case "out_for_delivery":
      return <Truck className="h-4 w-4 text-purple-500" />;
    case "cancelled":
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
}

function getStatusClass(status: string) {
  switch (status) {
    case "completed":
    case "delivered":
      return "bg-green-100 text-green-800";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "confirmed":
      return "bg-blue-100 text-blue-800";
    case "out_for_delivery":
      return "bg-purple-100 text-purple-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function getPaymentStatusIcon(status: string) {
  switch (status) {
    case "paid":
      return <DollarSign className="h-4 w-4 text-green-500" />;
    case "pending":
      return <Clock className="h-4 w-4 text-yellow-500" />;
    case "failed":
      return <XCircle className="h-4 w-4 text-red-500" />;
    default:
      return <CreditCard className="h-4 w-4 text-gray-500" />;
  }
}

function getPaymentStatusClass(status: string) {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "failed":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined
  });
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [billIds, setBillIds] = useState<{[key: string]: string}>({});
  const { user } = useAuth();
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  // Function to fetch orders that can be called at any time
  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      console.log("Fetching orders data...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Fetch orders with admin_id filter
      const { data, error } = await supabaseClient
        .from('orders')
        .select('*, order_items(*)')
        .eq('admin_id', user.id)
        .order('createdat', { ascending: false });
      
      if (error) {
        console.error('Error fetching orders:', error);
        setOrders([]);
        return;
      }
      
      // Apply business logic: if payment_status is "paid", ensure status is "delivered"
      // Also calculate the correct total based on unit_price * quantity
      const updatedOrders = data?.map(order => {
        let calculatedTotal = 0;
        
        // Calculate total from order_items if available
        if (order.order_items && order.order_items.length > 0) {
          calculatedTotal = order.order_items.reduce((sum: number, item: any) => {
            // Use sale_price which includes tax
            return sum + ((item.sale_price || 0) * (item.quantity || 0));
          }, 0);
        }
        
        // Update order with correct total and status
        const updatedOrder = {
          ...order,
          // Use calculated total if available, otherwise use existing total
          total: calculatedTotal > 0 ? calculatedTotal : order.total || order.totalamount || 0
        };
        
        // Ensure delivered status if paid
        if (updatedOrder.payment_status === "paid" && updatedOrder.status !== "delivered") {
          updatedOrder.status = "delivered";
        }
        
        return updatedOrder;
      });
      
      console.log('Fetched orders:', updatedOrders);
      setOrders(updatedOrders || []);
      
      // Fetch bill IDs for these orders
      if (updatedOrders && updatedOrders.length > 0) {
        const orderIds = updatedOrders.map(order => order.id);
        await fetchBillIds(orderIds);
      }
    } catch (error) {
      console.error('Error:', error);
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Function to fetch bill IDs for orders
  const fetchBillIds = async (orderIds: string[]) => {
    try {
      const { data, error } = await supabaseClient
        .from('bills')
        .select('id, order_id')
        .in('order_id', orderIds);
      
      if (error) {
        console.error('Error fetching bill IDs:', error);
        return;
      }
      
      const billIdMap: {[key: string]: string} = {};
      data?.forEach(bill => {
        billIdMap[bill.order_id] = bill.id;
      });
      
      setBillIds(billIdMap);
    } catch (error) {
      console.error('Error fetching bill IDs:', error);
    }
  };

  // Fetch orders when component mounts
  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);
  
  // Filter orders by search query
  const filteredBySearch = orders.filter(order => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      order.id?.toLowerCase().includes(query) ||
      order.store_name?.toLowerCase().includes(query) ||
      order.status?.toLowerCase().includes(query) ||
      order.payment_method?.toLowerCase().includes(query)
    );
  });
  
  // Filter orders by date range
  const filteredByDate = filteredBySearch.filter(order => {
    if (!dateRange?.from) return true;
    
    try {
      const orderDate = order.createdat ? parseISO(order.createdat) : null;
      if (!orderDate) return false;
      
      // If only from date is selected
      if (dateRange.from && !dateRange.to) {
        const fromDate = startOfDay(dateRange.from);
        const toDate = endOfDay(dateRange.from);
        return isWithinInterval(orderDate, { start: fromDate, end: toDate });
      }
      
      // If both from and to dates are selected
      if (dateRange.from && dateRange.to) {
        const fromDate = startOfDay(dateRange.from);
        const toDate = endOfDay(dateRange.to);
        return isWithinInterval(orderDate, { start: fromDate, end: toDate });
      }
      
      return true;
    } catch (error) {
      console.error('Date parsing error:', error);
      return false;
    }
  });
  
  // Filter orders by payment status
  const filteredByPayment = filteredByDate.filter(order => {
    if (!paymentFilter || paymentFilter === 'all') return true;
    return order.payment_status === paymentFilter;
  });
  
  // Filter orders by tab/status
  const displayedOrders = filteredByPayment.filter(order => {
    if (activeTab === "all") return true;
    
    // Special handling for pending tab to show both pending and confirmed orders
    if (activeTab === "pending" && (order.status === "pending" || order.status === "confirmed")) {
      return true;
    }
    
    return order.status === activeTab;
  });
  
  // Count orders by status
  const pendingOrders = orders.filter(order => 
    order.status === "pending" || order.status === "confirmed"
  ).length;
  
  // Count orders with unpaid payment status
  const unpaidOrders = orders.filter(order => order.payment_status === "unpaid").length;
  
  // Count delivered orders
  const deliveredOrders = orders.filter(order => order.status === "delivered").length;
  
  // Count orders by payment status
  const paidOrders = orders.filter(order => order.payment_status === "paid").length;
  
  // Count delivered orders for today
  const today = new Date().toISOString().split('T')[0];
  const deliveredTodayOrders = orders.filter(order => {
    return order.status === "delivered" && 
           order.createdat?.startsWith(today);
  }).length;
  
  // Clear all filters
  const clearFilters = () => {
    setSearchQuery("");
    setDateRange({ from: undefined, to: undefined });
    setPaymentFilter("all");
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Orders Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={clearFilters}>
            Clear Filters
          </Button>
          <Button variant="outline" onClick={fetchOrders}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : pendingOrders}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered Orders</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : deliveredOrders}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unpaid Orders</CardTitle>
            <CreditCard className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : unpaidOrders}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : deliveredTodayOrders}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="all">All Orders</TabsTrigger>
            <TabsTrigger value="pending">
              Pending
              {pendingOrders > 0 && (
                <span className="ml-1 rounded-full bg-yellow-100 px-2 py-0.5 text-xs text-yellow-800">
                  {pendingOrders}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="delivered">Delivered</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
          
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search orders..."
                className="pl-8 w-[200px]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} -{" "}
                        {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <CreditCard className="mr-2 h-4 w-4" />
                  Payment: {paymentFilter === 'all' ? 'All' : paymentFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={paymentFilter} onValueChange={setPaymentFilter}>
                  <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="paid">Paid</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="unpaid">Unpaid</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="pending">Pending</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        <TabsContent value="all" className="mt-4">
          {renderOrdersTable(displayedOrders, isLoading, billIds)}
        </TabsContent>
        <TabsContent value="pending" className="mt-4">
          {renderOrdersTable(displayedOrders, isLoading, billIds)}
        </TabsContent>
        <TabsContent value="delivered" className="mt-4">
          {renderOrdersTable(displayedOrders, isLoading, billIds)}
        </TabsContent>
        <TabsContent value="cancelled" className="mt-4">
          {renderOrdersTable(displayedOrders, isLoading, billIds)}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function renderOrdersTable(orders: any[], isLoading: boolean, billIds: {[key: string]: string}) {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  if (orders.length === 0) {
    return (
      <div className="rounded-md border p-8 text-center">
        <h3 className="text-lg font-medium">No orders found</h3>
        <p className="text-sm text-muted-foreground mt-2">
          No orders match your current filters. Try changing your search or filters.
        </p>
      </div>
    );
  }
  
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Store</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-medium">{order.id.substring(0, 8)}</TableCell>
              <TableCell>{order.store_name || "Unknown Store"}</TableCell>
              <TableCell>
                {order.createdat ? (
                  format(new Date(order.createdat), "MMM dd, yyyy")
                ) : (
                  "N/A"
                )}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {getStatusIcon(order.status)}
                  <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ${getStatusClass(order.status)}`}>
                    {order.status?.charAt(0).toUpperCase() + order.status?.slice(1) || "Unknown"}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {getPaymentStatusIcon(order.payment_status)}
                  <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ${getPaymentStatusClass(order.payment_status)}`}>
                    {order.payment_status?.charAt(0).toUpperCase() + order.payment_status?.slice(1) || "Unknown"}
                  </span>
                </div>
              </TableCell>
              <TableCell>₹{Number(order.total || order.totalamount || 0).toFixed(2)}</TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href={`/dashboard/orders/${order.id}`}>
                        View Details
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="text-destructive">
                      <Link href={`/dashboard/orders/delete/${order.id}`}>
                        Delete Order
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
} 