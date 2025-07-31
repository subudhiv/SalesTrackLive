"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/app/context/auth-context";
import { createBrowserClient } from "@supabase/ssr";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  CreditCard,
  DollarSign,
  CalendarRange,
  TrendingUp,
  BarChart3,
  PieChart,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";

// Define types for our data structures
type Order = {
  id: string;
  createdat: string;
  totalamount: string;
  payment_status: string;
  payment_method: string;
  status: string;
  storeid: string;
  stores?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    state?: string;
  };
};

type Visit = {
  id: string;
  createdat: string;
  visitdate: string;
  questionnaire_data: string | any;
  storeid: string;
  stores?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    state?: string;
  };
};

type PaymentData = {
  totalRevenue: number;
  paidOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
  paymentMethods: Record<string, number>;
  revenueByDay: Array<{date: string, amount: number}>;
  topStores: Array<{id: string, name: string, amount: number}>;
};

export default function PaymentAnalysisPage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("month");
  const [paymentData, setPaymentData] = useState<PaymentData>({
    totalRevenue: 0,
    paidOrders: 0,
    pendingOrders: 0,
    averageOrderValue: 0,
    paymentMethods: {},
    revenueByDay: [],
    topStores: []
  });
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  useEffect(() => {
    if (user) {
      fetchPaymentData();
    }
  }, [user, timeRange]);
  
  const fetchPaymentData = async () => {
    setIsLoading(true);
    try {
      // Get date range based on selected time range
      const today = new Date();
      let startDate;
      
      switch (timeRange) {
        case "week":
          startDate = new Date(today);
          startDate.setDate(today.getDate() - 7);
          break;
        case "month":
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 1);
          break;
        case "quarter":
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 3);
          break;
        case "year":
          startDate = new Date(today);
          startDate.setFullYear(today.getFullYear() - 1);
          break;
        default:
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 1);
      }
      
      const startDateStr = startDate.toISOString();
      
      // 1. Fetch orders data for payment analysis
      const { data: ordersData, error: ordersError } = await supabaseClient
        .from('orders')
        .select(`
          id, 
          createdat, 
          totalamount, 
          payment_status, 
          payment_method,
          status,
          storeid,
          stores:storeid (
            id,
            name,
            address,
            city,
            state
          )
        `)
        .eq('admin_id', user?.id)
        .gte('createdat', startDateStr)
        .order('createdat', { ascending: false });
      
      if (ordersError) {
        console.error('Error fetching orders:', ordersError.message);
      }
      
      // 2. Fetch visits with questionnaire_data for additional payment information
      const { data: visitsData, error: visitsError } = await supabaseClient
        .from('visits')
        .select(`
          id,
          createdat,
          visitdate,
          questionnaire_data,
          storeid,
          stores:storeid (
            id,
            name,
            address,
            city,
            state
          )
        `)
        .eq('admin_id', user?.id)
        .gte('createdat', startDateStr)
        .order('createdat', { ascending: false });
      
      if (visitsError) {
        console.error('Error fetching visits:', visitsError.message);
      }
      
      // Process orders data
      const orders = ordersData || [];
      console.log('Orders data:', orders);
      
      // Process visits data to extract order information from questionnaire_data
      const visitsWithOrders: any[] = [];
      
      if (visitsData) {
        visitsData.forEach(visit => {
          try {
            // Parse questionnaire_data if it's a string
            const questionnaireData = typeof visit.questionnaire_data === 'string' 
              ? JSON.parse(visit.questionnaire_data) 
              : visit.questionnaire_data;
            
            // Check if questionnaire_data contains order information
            if (questionnaireData && questionnaireData.order && 
                questionnaireData.order.items && 
                questionnaireData.order.items.length > 0) {
              
              // Calculate total amount from order items
              let totalAmount = 0;
              questionnaireData.order.items.forEach((item: any) => {
                const quantity = parseFloat(item.quantity) || 0;
                const price = parseFloat(item.price) || 0;
                totalAmount += quantity * price;
              });
              
              // Create a standardized order object from visit data
              visitsWithOrders.push({
                id: visit.id,
                createdat: visit.createdat || visit.visitdate,
                totalamount: totalAmount.toString(),
                payment_status: questionnaireData.order.payment_status || 'paid',
                payment_method: questionnaireData.order.paymentMethod || questionnaireData.order.payment_method || 'cash',
                status: 'delivered',
                storeid: visit.storeid,
                stores: visit.stores
              });
            }
          } catch (error) {
            console.error('Error processing visit questionnaire data:', error);
          }
        });
      }
      
      console.log('Visits with orders:', visitsWithOrders);
      
      // Combine both data sources
      const allOrders = [...orders, ...visitsWithOrders];
      
      if (allOrders.length === 0) {
        console.log('No payment data found');
        setPaymentData({
          totalRevenue: 0,
          paidOrders: 0,
          pendingOrders: 0,
          averageOrderValue: 0,
          paymentMethods: {},
          revenueByDay: [],
          topStores: []
        });
        setIsLoading(false);
        return;
      }
      
      // Process payment data
      const paidOrders = allOrders.filter(order => order.payment_status === 'paid') || [];
      const pendingOrders = allOrders.filter(order => order.payment_status !== 'paid') || [];
      
      const totalRevenue = paidOrders.reduce((sum, order) => sum + (parseFloat(order.totalamount) || 0), 0);
      const averageOrderValue = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
      
      // Calculate payment methods distribution
      const paymentMethods: Record<string, number> = {};
      paidOrders.forEach(order => {
        const method = order.payment_method || 'unknown';
        paymentMethods[method] = (paymentMethods[method] || 0) + 1;
      });
      
      // Calculate revenue by day
      const revenueByDay: Array<{date: string, amount: number}> = [];
      const dateMap = new Map<string, number>();
      
      paidOrders.forEach(order => {
        const date = new Date(order.createdat).toISOString().split('T')[0];
        const amount = parseFloat(order.totalamount) || 0;
        dateMap.set(date, (dateMap.get(date) || 0) + amount);
      });
      
      dateMap.forEach((amount, date) => {
        revenueByDay.push({ date, amount });
      });
      
      // Sort by date
      revenueByDay.sort((a, b) => a.date.localeCompare(b.date));
      
      // Get top performing stores by revenue
      const storeRevenue = new Map<string, {name: string, amount: number}>();
      paidOrders.forEach(order => {
        if (order.stores && order.storeid) {
          const storeName = order.stores.name || 'Unknown Store';
          const amount = parseFloat(order.totalamount) || 0;
          
          if (!storeRevenue.has(order.storeid)) {
            storeRevenue.set(order.storeid, { name: storeName, amount });
          } else {
            const current = storeRevenue.get(order.storeid)!;
            storeRevenue.set(order.storeid, { 
              name: current.name, 
              amount: current.amount + amount 
            });
          }
        }
      });
      
      const topStores = Array.from(storeRevenue.entries())
        .map(([id, data]) => ({ id, name: data.name, amount: data.amount }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);
      
      setPaymentData({
        totalRevenue,
        paidOrders: paidOrders.length,
        pendingOrders: pendingOrders.length,
        averageOrderValue,
        paymentMethods,
        revenueByDay,
        topStores
      });
      
    } catch (error) {
      console.error('Error in payment analysis:', error);
      setPaymentData({
        totalRevenue: 0,
        paidOrders: 0,
        pendingOrders: 0,
        averageOrderValue: 0,
        paymentMethods: {},
        revenueByDay: [],
        topStores: []
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Calculate growth compared to previous period
  const calculateGrowth = (current: number, previous: number) => {
    if (previous === 0) return 100; // If previous was 0, consider it 100% growth
    return ((current - previous) / previous) * 100;
  };
  
  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Payment Analysis</h1>
        
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Last 7 days</SelectItem>
              <SelectItem value="month">Last 30 days</SelectItem>
              <SelectItem value="quarter">Last 3 months</SelectItem>
              <SelectItem value="year">Last 12 months</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={fetchPaymentData}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(paymentData.totalRevenue)}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  <span className={`inline-flex items-center ${paymentData.totalRevenue > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {paymentData.totalRevenue > 0 ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                    {paymentData.totalRevenue > 0 ? '+' : ''}{formatCurrency(paymentData.totalRevenue)}
                  </span>
                  {' '}from previous period
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Paid Orders</CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{paymentData.paidOrders}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {paymentData.pendingOrders} pending orders
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(paymentData.averageOrderValue)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Per completed order
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Payment Success Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {paymentData.paidOrders + paymentData.pendingOrders > 0 
                    ? Math.round((paymentData.paidOrders / (paymentData.paidOrders + paymentData.pendingOrders)) * 100) 
                    : 0}%
                </div>
                <div className="mt-2 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full" 
                    style={{ 
                      width: `${paymentData.paidOrders + paymentData.pendingOrders > 0 
                        ? Math.round((paymentData.paidOrders / (paymentData.paidOrders + paymentData.pendingOrders)) * 100) 
                        : 0}%` 
                    }}
                  ></div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="methods">Payment Methods</TabsTrigger>
              <TabsTrigger value="stores">Top Stores</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Over Time</CardTitle>
                  <CardDescription>
                    Daily revenue for the selected time period
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  {paymentData.revenueByDay.length > 0 ? (
                    <div className="h-full">
                      {/* Placeholder for chart - in a real app, use a chart library */}
                      <div className="h-full flex items-end gap-1">
                        {paymentData.revenueByDay.map((day, index) => {
                          const maxAmount = Math.max(...paymentData.revenueByDay.map(d => d.amount));
                          const height = maxAmount > 0 ? (day.amount / maxAmount) * 100 : 0;
                          
                          return (
                            <div key={index} className="flex-1 flex flex-col items-center">
                              <div 
                                className="w-full bg-primary/80 rounded-t-sm" 
                                style={{ height: `${height}%` }}
                                title={`${new Date(day.date).toLocaleDateString()}: ${formatCurrency(day.amount)}`}
                              ></div>
                              <div className="text-xs mt-1 text-muted-foreground">
                                {new Date(day.date).getDate()}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <p className="text-muted-foreground">No revenue data available for the selected period</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="methods" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Payment Methods Distribution</CardTitle>
                  <CardDescription>
                    Breakdown of orders by payment method
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {Object.keys(paymentData.paymentMethods).length > 0 ? (
                    <div className="space-y-4">
                      {Object.entries(paymentData.paymentMethods).map(([method, count]) => {
                        const percentage = Math.round((count / paymentData.paidOrders) * 100);
                        
                        return (
                          <div key={method} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="capitalize">{method}</div>
                              <div className="text-sm text-muted-foreground">{count} orders ({percentage}%)</div>
                            </div>
                            <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  method === 'cash' ? 'bg-green-500' : 
                                  method === 'credit' ? 'bg-blue-500' : 
                                  method === 'upi' ? 'bg-purple-500' : 'bg-gray-500'
                                }`}
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center">
                      <p className="text-muted-foreground">No payment method data available</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="stores" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Top Performing Stores</CardTitle>
                  <CardDescription>
                    Stores with highest revenue in the selected period
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {paymentData.topStores.length > 0 ? (
                    <div className="space-y-4">
                      {paymentData.topStores.map((store, index) => {
                        const maxAmount = paymentData.topStores[0].amount;
                        const percentage = Math.round((store.amount / maxAmount) * 100);
                        
                        return (
                          <div key={store.id} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="font-medium">
                                {index + 1}. {store.name}
                              </div>
                              <div className="font-medium">{formatCurrency(store.amount)}</div>
                            </div>
                            <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full" 
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center">
                      <p className="text-muted-foreground">No store revenue data available</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
} 