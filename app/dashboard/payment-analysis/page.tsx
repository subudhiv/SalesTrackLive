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
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import MagicCard from "@/components/MagicCard";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  AreaChart
} from "recharts";
import { 
  CreditCard,
  DollarSign,
  CalendarRange,
  CalendarIcon,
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
  total_amount: number;
  payment_status: string;
  payment_method: string;
  status: string;
  credit_type?: string;
  credit_days?: number;
  order_date: string;
  last_payment_date?: string;
  last_payment_method?: string;
  paid_amount?: number;
  discount?: number;
  store_id: string;
  stores?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    state?: string;
  };
  profiles?: {
    id: string;
    fullname: string;
    email: string;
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
  // New fields for credit and outstanding analysis
  cashOrders: number;
  creditOrders: number;
  outstandingAmount: number;
  outstandingOrders: number;
  creditTypes: Record<string, number>;
  outstandingByStore: Array<{id: string, name: string, amount: number, days: number}>;
  cancelledOrders: number;
  averagePaymentTime: number;
};

export default function PaymentAnalysisPage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  
  // Date range states
  const today = new Date();
  const oneMonthAgo = new Date(today);
  oneMonthAgo.setMonth(today.getMonth() - 1);
  
  const [startDate, setStartDate] = useState<Date>(oneMonthAgo);
  const [endDate, setEndDate] = useState<Date>(today);
  
  const [merchandiserFilter, setMerchandiserFilter] = useState<string>("all");
  const [managerFilter, setManagerFilter] = useState<string>("all");
  const [merchandisers, setMerchandisers] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>("");
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [paymentData, setPaymentData] = useState<PaymentData>({
    totalRevenue: 0,
    paidOrders: 0,
    pendingOrders: 0,
    averageOrderValue: 0,
    paymentMethods: {},
    revenueByDay: [],
    topStores: [],
    cashOrders: 0,
    creditOrders: 0,
    outstandingAmount: 0,
    outstandingOrders: 0,
    creditTypes: {},
    outstandingByStore: [],
    cancelledOrders: 0,
    averagePaymentTime: 0
  });
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  useEffect(() => {
    if (user) {
      fetchFilters();
      fetchPaymentData();
    }
  }, [user, startDate, endDate]);
  
  // Fetch data when filters change
  useEffect(() => {
    if (user) {
      fetchPaymentData();
    }
  }, [merchandiserFilter, managerFilter]);
  
  // Function to fetch merchandisers and managers for filters
  const fetchFilters = async () => {
    try {
      if (!user?.id) return;
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin';
      let userProfileId = null;
      
      try {
        const profileResponse = await fetch(`/api/profiles/${user.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          userRole = profileData.role || 'admin';
          userProfileId = profileData.id;
        }
      } catch (error) {
        console.error("Error getting user profile:", error);
      }
      
      if (userRole === 'admin') {
        // Admin sees all merchandisers and managers under their admin_id
        const [merchandisersResult, managersResult] = await Promise.all([
          supabaseClient
            .from('profiles')
            .select('id, fullname, email')
            .eq('role', 'merchandiser')
            .eq('admin_id', user.id)
            .order('fullname'),
          supabaseClient
            .from('profiles')
            .select('id, fullname, email')
            .eq('role', 'manager')
            .eq('admin_id', user.id)
            .order('fullname')
        ]);
        
        setMerchandisers(merchandisersResult.data || []);
        setManagers(managersResult.data || []);
      } else if (userRole === 'manager') {
        // Manager sees only their assigned merchandisers and themselves
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabaseClient
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            const { data: merchandisersData } = await supabaseClient
              .from('profiles')
              .select('id, fullname, email')
              .in('id', merchandiserIds)
              .order('fullname');
            
            setMerchandisers(merchandisersData || []);
            setManagers([{ id: userProfileId, fullname: 'My Team', email: '' }]);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching filters:', error);
    }
  };

  const fetchPaymentData = async () => {
    setIsLoading(true);
    try {
      // Use the selected date range from state
      const startDateStr = startDate.toISOString();
      const endDateStr = endDate.toISOString();
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin'; // Default to admin
      let userProfileId = null;
      
      try {
        const profileResponse = await fetch(`/api/profiles/${user?.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          userRole = profileData.role || 'admin';
          userProfileId = profileData.id;
        }
      } catch (error) {
        console.error("Error getting user profile:", error);
      }
      
      // 1. Fetch orders data for payment analysis based on user role
      let ordersData: any[] | null = null;
      let ordersError: any = null;
      
      if (userRole === 'admin') {
        // Admin sees all orders under their admin_id
        let ordersQuery = supabaseClient
          .from('orders')
          .select(`
            *,
            stores:store_id (
              id,
              name,
              address,
              city,
              state
            ),
            profiles:merchandiser_id (
              id,
              fullname,
              email
            )
          `)
          .eq('admin_id', user?.id)
          .gte('createdat', startDateStr)
          .lte('createdat', endDateStr);
        
        // Apply merchandiser filter if selected
        if (merchandiserFilter !== 'all') {
          ordersQuery = ordersQuery.eq('merchandiser_id', merchandiserFilter);
        }
        
        const ordersResult = await ordersQuery.order('createdat', { ascending: false });
        ordersData = ordersResult.data;
        ordersError = ordersResult.error;
      } else if (userRole === 'manager') {
        // Manager sees orders and visits from their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabaseClient
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            let merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            // Apply additional merchandiser filter if selected
            if (merchandiserFilter !== 'all') {
              merchandiserIds = merchandiserIds.filter(id => id === merchandiserFilter);
            }
            
            if (merchandiserIds.length > 0) {
              // Get orders from these merchandisers
              const ordersResult = await supabaseClient
                .from('orders')
                .select(`
                  *,
                  stores:store_id (
                    id,
                    name,
                    address,
                    city,
                    state
                  ),
                  profiles:merchandiser_id (
                    id,
                    fullname,
                    email
                  )
                `)
                .in('merchandiser_id', merchandiserIds)
                .eq('admin_id', user?.id)
                .gte('createdat', startDateStr)
                .lte('createdat', endDateStr)
                .order('createdat', { ascending: false });
              ordersData = ordersResult.data;
              ordersError = ordersResult.error;
            } else {
              ordersData = [];
              ordersError = null;
            }
          } else {
            ordersData = [];
            ordersError = null;
          }
        } else {
          ordersData = [];
          ordersError = null;
        }
      } else {
        // Other roles cannot access payment analysis
        ordersData = [];
        ordersError = null;
      }
      
      if (ordersError) {
        console.error('Error fetching orders:', ordersError.message);
      }
      
      // All filtering is now handled in the queries above
      
      // Use only real orders from the orders table - no fake data from visits
      // Date filtering is now handled at the database level
      let allOrdersData: any[] = ordersData || [];
      
      setAllOrders(allOrdersData);
      console.log(`📊 Orders fetched (with date filter applied): ${allOrdersData.length}`);
      console.log('📅 Date range applied:', { 
        startDate: startDate.toDateString(), 
        endDate: endDate.toDateString(),
        startDateStr,
        endDateStr
      });
      console.log('👤 User role:', userRole);
      console.log('👥 Merchandiser filter:', merchandiserFilter);
      
      // Debug: Show sample order dates
      if (allOrdersData && allOrdersData.length > 0) {
        console.log('📋 Sample order dates (filtered):');
        allOrdersData.slice(0, 3).forEach((order, index) => {
          console.log(`Order ${index + 1}:`, {
            id: order.id,
            createdat: order.createdat,
            order_date: order.order_date,
            createdDate: new Date(order.createdat).toDateString(),
            orderDate: order.order_date ? new Date(order.order_date).toDateString() : 'N/A'
          });
        });
      }
      
      if (allOrdersData.length === 0) {
        console.log('No payment data found');
        setPaymentData({
          totalRevenue: 0,
          paidOrders: 0,
          pendingOrders: 0,
          averageOrderValue: 0,
          paymentMethods: {},
          revenueByDay: [],
          topStores: [],
          cashOrders: 0,
          creditOrders: 0,
          outstandingAmount: 0,
          outstandingOrders: 0,
          creditTypes: {},
          outstandingByStore: [],
          cancelledOrders: 0,
          averagePaymentTime: 0
        });
        setIsLoading(false);
        return;
      }
      
      // Separate cash and credit orders
      const cashOrders = allOrdersData.filter(order => order.payment_method === 'cash');
      const creditOrders = allOrdersData.filter(order => order.payment_method === 'credit');
      
      // Calculate outstanding amounts for credit orders
      const today = new Date();
      const outstandingOrders: Order[] = [];
      const outstandingByStore: Array<{id: string, name: string, amount: number, days: number}> = [];
      let totalOutstandingAmount = 0;
      
      creditOrders.forEach(order => {
        const orderDate = new Date(order.order_date || order.createdat);
        const daysSinceOrder = Math.floor((today.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
        
        let isOutstanding = false;
        
        if (order.credit_type === 'days' && order.credit_days) {
          // For days-based credit, check if payment is overdue
          isOutstanding = daysSinceOrder > order.credit_days && order.payment_status !== 'paid';
        } else if (order.credit_type === 'bill-to-bill') {
          // For bill-to-bill credit, check if there's a newer order from the same store
          const hasNewerOrder = allOrdersData.some(otherOrder => 
            otherOrder.store_id === order.store_id && 
            otherOrder.id !== order.id &&
            new Date(otherOrder.order_date || otherOrder.createdat) > orderDate
          );
          isOutstanding = !hasNewerOrder && order.payment_status !== 'paid';
        }
        
        if (isOutstanding) {
          outstandingOrders.push(order);
          totalOutstandingAmount += order.total_amount;
          
          // Add to store breakdown
          const storeName = order.stores?.name || 'Unknown Store';
          const existingStore = outstandingByStore.find(s => s.id === order.store_id);
          if (existingStore) {
            existingStore.amount += order.total_amount;
          } else {
            outstandingByStore.push({
              id: order.store_id,
              name: storeName,
              amount: order.total_amount,
              days: daysSinceOrder
            });
          }
        }
      });
      
      // Process payment data
      const paidOrders = allOrdersData.filter(order => order.payment_status === 'paid');
      const pendingOrders = allOrdersData.filter(order => 
        order.payment_status !== 'paid' && order.status !== 'cancelled'
      );
      const cancelledOrders = allOrdersData.filter(order => order.status === 'cancelled');
      
      const totalRevenue = paidOrders.reduce((sum, order) => sum + order.total_amount, 0);
      const averageOrderValue = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
      
      // Calculate payment methods distribution
      const paymentMethods: Record<string, number> = {};
      paidOrders.forEach(order => {
        const method = order.payment_method || 'unknown';
        paymentMethods[method] = (paymentMethods[method] || 0) + 1;
      });
      
      // Calculate credit types distribution
      const creditTypes: Record<string, number> = {};
      creditOrders.forEach(order => {
        const creditType = order.credit_type || 'unknown';
        creditTypes[creditType] = (creditTypes[creditType] || 0) + 1;
      });
      
      // Calculate average payment time for credit orders
      let totalPaymentDays = 0;
      let paidCreditOrders = 0;
      
      creditOrders.forEach(order => {
        if (order.payment_status === 'paid' && order.last_payment_date) {
          const orderDate = new Date(order.order_date || order.createdat);
          const paymentDate = new Date(order.last_payment_date);
          const daysDiff = Math.floor((paymentDate.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
          if (daysDiff >= 0) {
            totalPaymentDays += daysDiff;
            paidCreditOrders++;
          }
        }
      });
      
      const averagePaymentTime = paidCreditOrders > 0 ? Math.round(totalPaymentDays / paidCreditOrders) : 0;
      
      // Calculate revenue by day with proper logic
      const revenueByDay: Array<{date: string, amount: number, orders: number, formattedDate: string}> = [];
      const dateMap = new Map<string, {amount: number, orders: number}>();
      
      // Process direct orders
      paidOrders.forEach(order => {
        const date = new Date(order.createdat).toISOString().split('T')[0];
        const amount = order.total_amount || 0;
        
        if (dateMap.has(date)) {
          const existing = dateMap.get(date)!;
          dateMap.set(date, {
            amount: existing.amount + amount,
            orders: existing.orders + 1
          });
        } else {
          dateMap.set(date, { amount, orders: 1 });
        }
      });
      
      // Only process real orders from orders table - no visits data
      
      // Convert to array and sort by date
      dateMap.forEach((data, date) => {
        revenueByDay.push({
          date,
          amount: data.amount,
          orders: data.orders,
          formattedDate: format(new Date(date), 'MMM dd')
        });
      });
      
      revenueByDay.sort((a, b) => a.date.localeCompare(b.date));
      
      // Get top performing stores by revenue
      const storeRevenue = new Map<string, {name: string, amount: number}>();
      paidOrders.forEach(order => {
        if (order.stores && order.store_id) {
          const storeName = order.stores.name || 'Unknown Store';
          const amount = order.total_amount || 0;
          
          if (!storeRevenue.has(order.store_id)) {
            storeRevenue.set(order.store_id, { name: storeName, amount });
          } else {
            const current = storeRevenue.get(order.store_id)!;
            storeRevenue.set(order.store_id, { 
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
        topStores,
        cashOrders: cashOrders.length,
        creditOrders: creditOrders.length,
        outstandingAmount: totalOutstandingAmount,
        outstandingOrders: outstandingOrders.length,
        creditTypes,
        outstandingByStore: outstandingByStore.sort((a, b) => b.amount - a.amount),
        cancelledOrders: cancelledOrders.length,
        averagePaymentTime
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
        topStores: [],
        cashOrders: 0,
        creditOrders: 0,
        outstandingAmount: 0,
        outstandingOrders: 0,
        creditTypes: {},
        outstandingByStore: [],
        cancelledOrders: 0,
        averagePaymentTime: 0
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
          {/* Start Date Picker */}
          <div className="flex items-center">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-[180px] justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, "PPP") : <span>Start date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={(date) => date && setStartDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
          
          {/* End Date Picker */}
          <div className="flex items-center">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-[180px] justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, "PPP") : <span>End date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={(date) => date && setEndDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
          
          {/* Merchandiser Filter */}
          <Select value={merchandiserFilter} onValueChange={setMerchandiserFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select merchandiser" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Merchandisers</SelectItem>
              {merchandisers.map((merchandiser) => (
                <SelectItem key={merchandiser.id} value={merchandiser.id}>
                  {merchandiser.fullname}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {/* Manager Filter */}
          <Select value={managerFilter} onValueChange={setManagerFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select manager" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Managers</SelectItem>
              {managers.map((manager) => (
                <SelectItem key={manager.id} value={manager.id}>
                  {manager.fullname}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {/* Clear Filters Button */}
          {(merchandiserFilter !== 'all' || managerFilter !== 'all') && (
            <Button 
              variant="outline" 
              onClick={() => {
                setMerchandiserFilter('all');
                setManagerFilter('all');
                fetchPaymentData();
              }}
              className="text-destructive hover:text-destructive"
            >
              Clear Filters
            </Button>
          )}
          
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
          {/* Filter Summary */}
          {(merchandiserFilter !== 'all' || managerFilter !== 'all') && (
            <div className="p-3 bg-muted/30 border border-border rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Active Filters:</span>
                {merchandiserFilter !== 'all' && (
                  <span className="px-2 py-1 bg-muted rounded">
                    Merchandiser: {merchandisers.find(m => m.id === merchandiserFilter)?.fullname || 'Unknown'}
                  </span>
                )}
                {managerFilter !== 'all' && (
                  <span className="px-2 py-1 bg-muted rounded">
                    Manager: {managers.find(m => m.id === managerFilter)?.fullname || 'Unknown'}
                  </span>
                )}
                <span className="px-2 py-1 bg-muted rounded">
                  Date Range: {format(startDate, "MMM d, yyyy")} - {format(endDate, "MMM d, yyyy")}
                </span>
              </div>
            </div>
          )}
          
          {/* Key Metrics - Clean 2 Row Layout */}
          <div className="space-y-8">
            {/* Row 1: Core Business Metrics */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                      <p className="text-3xl font-bold mt-2">{formatCurrency(paymentData.totalRevenue)}</p>
                    </div>
                    <DollarSign className="h-8 w-8 text-muted-foreground" />
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Orders</p>
                      <p className="text-3xl font-bold mt-2">{paymentData.paidOrders + paymentData.pendingOrders + paymentData.cancelledOrders}</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-muted-foreground" />
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Average Order Value</p>
                      <p className="text-3xl font-bold mt-2">{formatCurrency(paymentData.averageOrderValue)}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-muted-foreground" />
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="14, 165, 233" clickEffect={true}>
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                      <p className="text-3xl font-bold mt-2">
                        {paymentData.paidOrders + paymentData.pendingOrders > 0 
                          ? Math.round((paymentData.paidOrders / (paymentData.paidOrders + paymentData.pendingOrders)) * 100) 
                          : 0}%
                      </p>
                    </div>
                    <CreditCard className="h-8 w-8 text-muted-foreground" />
                  </div>
                </Card>
              </MagicCard>
            </div>
            
            {/* Row 2: Order Status & Payment Types */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-6">
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
                <Card className="p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground">Paid Orders</p>
                    <p className="text-2xl font-bold text-green-600 mt-2">{paymentData.paidOrders}</p>
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
                <Card className="p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground">Unpaid Orders</p>
                    <p className="text-2xl font-bold text-orange-600 mt-2">{paymentData.pendingOrders}</p>
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="107, 114, 128" clickEffect={true}>
                <Card className="p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground">Cancelled Orders</p>
                    <p className="text-2xl font-bold text-gray-600 mt-2">{paymentData.cancelledOrders}</p>
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
                <Card className="p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground">Cash Orders</p>
                    <p className="text-2xl font-bold text-green-600 mt-2">{paymentData.cashOrders}</p>
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
                <Card className="p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground">Credit Orders</p>
                    <p className="text-2xl font-bold text-blue-600 mt-2">{paymentData.creditOrders}</p>
                  </div>
                </Card>
              </MagicCard>
              
              <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
                <Card className="p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground">Outstanding</p>
                    <p className="text-2xl font-bold text-red-600 mt-2">{formatCurrency(paymentData.outstandingAmount)}</p>
                  </div>
                </Card>
              </MagicCard>
            </div>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value=""></TabsTrigger>
              <TabsTrigger value="cash">Cash Orders</TabsTrigger>
              <TabsTrigger value="credit">Credit Orders</TabsTrigger>
              <TabsTrigger value="outstanding">Outstanding</TabsTrigger>
              <TabsTrigger value="stores">Top Stores</TabsTrigger>
            </TabsList>
            
            <TabsContent value="" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Over Time</CardTitle>
                  <CardDescription>
                    Daily revenue for the selected time period
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {paymentData.revenueByDay.length > 0 ? (
                    <div className="h-[400px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={paymentData.revenueByDay}
                          margin={{
                            top: 20,
                            right: 30,
                            left: 20,
                            bottom: 20,
                          }}
                        >
                          <defs>
                            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="formattedDate" 
                            stroke="#6b7280"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis 
                            stroke="#6b7280"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => `₹${value.toLocaleString()}`}
                          />
                          <Tooltip
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                  <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
                                    <p className="font-semibold text-gray-900 dark:text-white">
                                      {format(new Date(data.date), 'EEEE, MMMM dd, yyyy')}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                      <p className="text-sm text-gray-600 dark:text-gray-300">
                                        Revenue: <span className="font-semibold text-green-600">₹{data.amount.toLocaleString()}</span>
                                      </p>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                      {data.orders} order{data.orders !== 1 ? 's' : ''}
                                    </p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="amount"
                            stroke="#10b981"
                            strokeWidth={3}
                            fill="url(#revenueGradient)"
                            dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2, fill: '#fff' }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-[400px] flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-6xl mb-4">📊</div>
                        <h3 className="text-xl font-semibold mb-2 text-gray-600 dark:text-gray-400">No Revenue Data</h3>
                        <p className="text-gray-500 dark:text-gray-500">No revenue data available for the selected period</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Additional Chart - Bar Chart for comparison */}
              {paymentData.revenueByDay.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue Breakdown</CardTitle>
                    <CardDescription>
                      Daily revenue comparison with order counts
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={paymentData.revenueByDay}
                          margin={{
                            top: 20,
                            right: 30,
                            left: 20,
                            bottom: 20,
                          }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis 
                            dataKey="formattedDate" 
                            stroke="#6b7280"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis 
                            stroke="#6b7280"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => `₹${value.toLocaleString()}`}
                          />
                          <Tooltip
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                  <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
                                    <p className="font-semibold text-gray-900 dark:text-white">
                                      {format(new Date(data.date), 'EEEE, MMMM dd, yyyy')}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                                      <p className="text-sm text-gray-600 dark:text-gray-300">
                                        Revenue: <span className="font-semibold text-blue-600">₹{data.amount.toLocaleString()}</span>
                                      </p>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                      {data.orders} order{data.orders !== 1 ? 's' : ''}
                                    </p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Bar 
                            dataKey="amount" 
                            fill="#3b82f6"
                            radius={[4, 4, 0, 0]}
                            stroke="#1d4ed8"
                            strokeWidth={1}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              )}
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
            
            {/* Cash Orders Tab */}
            <TabsContent value="cash" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Cash Orders Details</CardTitle>
                  <CardDescription>
                    Detailed view of all cash transactions with immediate payment information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-3 font-medium">S.No</th>
                          <th className="text-left p-3 font-medium">Order ID</th>
                          <th className="text-left p-3 font-medium">Amount</th>
                          <th className="text-left p-3 font-medium">Order Date</th>
                          <th className="text-left p-3 font-medium">Store Name</th>
                          <th className="text-left p-3 font-medium">Store Address</th>
                          <th className="text-left p-3 font-medium">Merchandiser</th>
                          <th className="text-left p-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allOrders
                          .filter(order => order.payment_method === 'cash')
                          .map((order, index) => {
                            const orderDate = new Date(order.order_date || order.createdat);
                            
                            return (
                              <tr key={order.id} className="border-b hover:bg-muted/50">
                                <td className="p-3 text-sm font-medium text-center">{index + 1}</td>
                                <td className="p-3 text-sm font-mono">{order.id.slice(0, 8)}...</td>
                                <td className="p-3 font-medium">{formatCurrency(order.total_amount)}</td>
                                <td className="p-3 text-sm">{format(orderDate, 'MMM dd, yyyy HH:mm')}</td>
                                <td className="p-3 text-sm font-medium">{order.stores?.name || 'Unknown Store'}</td>
                                <td className="p-3 text-sm text-muted-foreground">
                                  {order.stores?.address ? 
                                    `${order.stores.address}${order.stores.city ? `, ${order.stores.city}` : ''}${order.stores.state ? `, ${order.stores.state}` : ''}` 
                                    : 'N/A'
                                  }
                                </td>
                                <td className="p-3 text-sm">{order.profiles?.fullname || 'Unknown'}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    order.payment_status === 'paid' 
                                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                      : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                                  }`}>
                                    {order.payment_status?.toUpperCase() || 'UNKNOWN'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                  
                  {allOrders.filter(order => order.payment_method === 'cash').length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No cash orders found in the selected period
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Credit Orders Tab */}
            <TabsContent value="credit" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Credit Orders Details</CardTitle>
                  <CardDescription>
                    Detailed view of all credit transactions with payment information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-3 font-medium">S.No</th>
                          <th className="text-left p-3 font-medium">Order ID</th>
                          <th className="text-left p-3 font-medium">Amount</th>
                          <th className="text-left p-3 font-medium">Credit Type</th>
                          <th className="text-left p-3 font-medium">Credit Days</th>
                          <th className="text-left p-3 font-medium">Order Date</th>
                          <th className="text-left p-3 font-medium">Store Name</th>
                          <th className="text-left p-3 font-medium">Merchandiser</th>
                          <th className="text-left p-3 font-medium">Payment Date</th>
                          <th className="text-left p-3 font-medium">Payment Time</th>
                          <th className="text-left p-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allOrders
                          .filter(order => order.payment_method === 'credit')
                          .map((order, index) => {
                            const orderDate = new Date(order.order_date || order.createdat);
                            const paymentDate = order.last_payment_date ? new Date(order.last_payment_date) : null;
                            const paymentTime = paymentDate ? 
                              Math.floor((paymentDate.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24)) : 
                              null;
                            
                            return (
                              <tr key={order.id} className="border-b hover:bg-muted/50">
                                <td className="p-3 text-sm font-medium text-center">{index + 1}</td>
                                <td className="p-3 text-sm font-mono">{order.id.slice(0, 8)}...</td>
                                <td className="p-3 font-medium">{formatCurrency(order.total_amount)}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    order.credit_type === 'bill-to-bill' 
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' 
                                      : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  }`}>
                                    {order.credit_type?.replace('-', ' ').toUpperCase() || 'Unknown'}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-center">
                                  {order.credit_days ? `${order.credit_days} days` : 'N/A'}
                                </td>
                                <td className="p-3 text-sm">{format(orderDate, 'MMM dd, yyyy HH:mm')}</td>
                                <td className="p-3 text-sm font-medium">{order.stores?.name || 'Unknown Store'}</td>
                                <td className="p-3 text-sm">{order.profiles?.fullname || 'Unknown'}</td>
                                <td className="p-3 text-sm">
                                  {paymentDate ? format(paymentDate, 'MMM dd, yyyy HH:mm') : 'Not recorded'}
                                </td>
                                <td className="p-3 text-sm">
                                  {paymentTime !== null ? (
                                    <span className={`px-2 py-1 rounded text-xs ${
                                      paymentTime === 0 ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                      paymentTime <= 1 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                      'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                    }`}>
                                      {paymentTime === 0 ? 'Same day' : `${paymentTime} days`}
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">N/A</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    order.payment_status === 'paid' 
                                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                      : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                                  }`}>
                                    {order.payment_status?.toUpperCase() || 'UNKNOWN'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                  
                  {allOrders.filter(order => order.payment_method === 'credit').length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No credit orders found in the selected period
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Outstanding Amount Tab */}
            <TabsContent value="outstanding" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Outstanding Orders Details</CardTitle>
                  <CardDescription>
                    Detailed view of all overdue credit orders requiring payment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-3 font-medium">S.No</th>
                          <th className="text-left p-3 font-medium">Order ID</th>
                          <th className="text-left p-3 font-medium">Amount</th>
                          <th className="text-left p-3 font-medium">Credit Type</th>
                          <th className="text-left p-3 font-medium">Credit Days</th>
                          <th className="text-left p-3 font-medium">Order Date</th>
                          <th className="text-left p-3 font-medium">Days Overdue</th>
                          <th className="text-left p-3 font-medium">Store Name</th>
                          <th className="text-left p-3 font-medium">Store Address</th>
                          <th className="text-left p-3 font-medium">Merchandiser</th>
                          <th className="text-left p-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allOrders
                          .filter(order => {
                            if (order.payment_method !== 'credit' || order.payment_status === 'paid') return false;
                            
                            const orderDate = new Date(order.order_date || order.createdat);
                            const today = new Date();
                            const daysSinceOrder = Math.floor((today.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
                            
                            if (order.credit_type === 'days' && order.credit_days) {
                              return daysSinceOrder > order.credit_days;
                            } else if (order.credit_type === 'bill-to-bill') {
                              const hasNewerOrder = allOrders.some(otherOrder => 
                                otherOrder.store_id === order.store_id && 
                                otherOrder.id !== order.id &&
                                new Date(otherOrder.order_date || otherOrder.createdat) > orderDate
                              );
                              return !hasNewerOrder;
                            }
                            return false;
                          })
                          .map((order, index) => {
                            const orderDate = new Date(order.order_date || order.createdat);
                            const today = new Date();
                            const daysSinceOrder = Math.floor((today.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
                            
                            return (
                              <tr key={order.id} className="border-b hover:bg-muted/50">
                                <td className="p-3 text-sm font-medium text-center">{index + 1}</td>
                                <td className="p-3 text-sm font-mono">{order.id.slice(0, 8)}...</td>
                                <td className="p-3 font-medium text-red-600">{formatCurrency(order.total_amount)}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-1 rounded-full text-xs ${
                                    order.credit_type === 'bill-to-bill' 
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' 
                                      : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  }`}>
                                    {order.credit_type?.replace('-', ' ').toUpperCase() || 'Unknown'}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-center">
                                  {order.credit_days ? `${order.credit_days} days` : 'N/A'}
                                </td>
                                <td className="p-3 text-sm">{format(orderDate, 'MMM dd, yyyy HH:mm')}</td>
                                <td className="p-3">
                                  <span className="px-2 py-1 rounded text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                                    {daysSinceOrder} days
                                  </span>
                                </td>
                                <td className="p-3 text-sm font-medium">{order.stores?.name || 'Unknown Store'}</td>
                                <td className="p-3 text-sm text-muted-foreground">
                                  {order.stores?.address ? 
                                    `${order.stores.address}${order.stores.city ? `, ${order.stores.city}` : ''}${order.stores.state ? `, ${order.stores.state}` : ''}` 
                                    : 'N/A'
                                  }
                                </td>
                                <td className="p-3 text-sm">{order.profiles?.fullname || 'Unknown'}</td>
                                <td className="p-3">
                                  <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                                    OVERDUE
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                  
                  {allOrders.filter(order => {
                    if (order.payment_method !== 'credit' || order.payment_status === 'paid') return false;
                    const orderDate = new Date(order.order_date || order.createdat);
                    const today = new Date();
                    const daysSinceOrder = Math.floor((today.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
                    
                    if (order.credit_type === 'days' && order.credit_days) {
                      return daysSinceOrder > order.credit_days;
                    } else if (order.credit_type === 'bill-to-bill') {
                      const hasNewerOrder = allOrders.some(otherOrder => 
                        otherOrder.store_id === order.store_id && 
                        otherOrder.id !== order.id &&
                        new Date(otherOrder.order_date || otherOrder.createdat) > orderDate
                      );
                      return !hasNewerOrder;
                    }
                    return false;
                  }).length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No outstanding orders found - all credit orders are paid on time! 🎉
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