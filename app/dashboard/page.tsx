"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { SlideTabs } from "@/components/ui/slide-tabs";
import { Users, ShoppingCart, Store as StoreIcon, BarChart, MapPin, ArrowUp, ArrowDown, Filter, Calendar, User, Route } from "lucide-react";
import { getDashboardStats, getRecentVisits, getMerchandisers, getActiveStores, Profile, Visit, Order, Store } from "@/app/lib/supabase";
import { useAuth } from "@/app/context/auth-context";
import { createBrowserClient } from "@supabase/ssr";
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area,
  BarChart as RechartsBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend 
} from 'recharts';
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from "date-fns";
import { DateRange } from "react-day-picker";
import MagicCard from "@/components/MagicCard";

// Define dashboard stats type
interface DashboardStats {
  merchandisers: number;
  ordersThisMonth: number;
  revenueThisMonth: number;
  activeStores: number;
  visitsThisMonth: number;
}

// Extend Visit and Order types to include stores property
interface VisitWithStore extends Visit {
  stores?: {
    name?: string;
    city?: string;
    state?: string;
    beat?: string;
  };
}

interface OrderWithStore extends Order {
  stores?: {
    name?: string;
    city?: string;
    state?: string;
    beat?: string;
  };
}

// Extend the Store interface to include beat property
interface ExtendedStore extends Store {
  beat?: string;
}

// Define filter state interface
interface FilterState {
  location: string;
  merchandiser: string;
  beat: string;
  dateRange: DateRange | undefined;
}

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    merchandisers: 0,
    ordersThisMonth: 0,
    revenueThisMonth: 0,
    activeStores: 0,
    visitsThisMonth: 0
  });
  const [recentVisits, setRecentVisits] = useState<VisitWithStore[]>([]);
  const [recentOrders, setRecentOrders] = useState<OrderWithStore[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  
  // Define tabs for SlideTabs component
  const tabs = ["Overview", "Recent Activities", "Merchandisers", "Store Analysis", "Visits", "Products analysis"];
  const tabValues = ["overview", "recent", "merchandisers", "stores", "visits", "products"];
  const selectedTabIndex = tabValues.indexOf(activeTab);
  const [allVisits, setAllVisits] = useState<Visit[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [merchandisers, setMerchandisers] = useState<Profile[]>([]);
  const [activeStores, setActiveStores] = useState<ExtendedStore[]>([]);
  const [hasMonthlyOrders, setHasMonthlyOrders] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [visitData, setVisitData] = useState<any[]>([]);
  const [chartDataFetched, setChartDataFetched] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState<FilterState>({
    location: "all",
    merchandiser: "all",
    beat: "all",
    dateRange: {
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date())
    }
  });
  
  // Lists for filter dropdowns
  const [locations, setLocations] = useState<string[]>(['all']);
  const [beats, setBeats] = useState<string[]>(['all']);
  const [showFilters, setShowFilters] = useState(false);

  // Initialize user profile and fetch data
  useEffect(() => {
    // Only run when auth is loaded and user is available
    if (authLoading) return;
    if (!user) {
      console.log("No user found, waiting for authentication");
      return;
    }

    async function initializeAndFetchData() {
      setIsLoading(true);
      setError(null);
      
      try {
        console.log("Starting dashboard initialization with user ID:", user?.id);
        
        if (!user?.id) {
          throw new Error("User ID is required");
        }
        
        // STEP 1: Create a consistent Supabase client that will be used throughout
        console.log("STEP 1: Creating consistent Supabase client");
        const supabaseClient = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        // STEP 2: Force a session refresh to ensure authentication is fully established
        console.log("STEP 2: Refreshing authentication session");
        const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
        if (sessionError) {
          console.error("Error refreshing session:", sessionError);
          throw new Error("Failed to refresh authentication session");
        }
        
        if (!sessionData.session) {
          console.error("No authenticated session found");
          throw new Error("You must be logged in to view the dashboard");
        }
        
        const userId = sessionData.session.user.id;
        console.log(`Using authenticated user ID: ${userId}`);
        
        // STEP 3: Get user profile and role to determine data access
        console.log("STEP 3: Getting user profile and role");
        let userRole = 'admin'; // Default to admin
        let userProfileId = null;
        
        try {
          const profileResponse = await fetch(`/api/profiles/${userId}?initialize=true`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            userRole = profileData.role || 'admin';
            userProfileId = profileData.id;
            console.log("Profile initialized successfully:", profileData);
            console.log("User role:", userRole);
          } else {
            console.error("Error initializing profile via API:", profileResponse.status);
          }
        } catch (error) {
          console.error("Error calling profile initialization API:", error);
        }
        
        // STEP 4: Now fetch all dashboard data with proper error handling and role-based filtering
        console.log("STEP 4: Fetching dashboard data with role-based filtering");

        // Fetch dashboard stats
        console.log("Fetching dashboard stats...");
        try {
          // Get current month's first day
          const now = new Date();
          const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
          
          // Get merchandiser count based on user role
          let merchandisersCount = 0;
          if (userRole === 'admin') {
            // Admin sees all merchandisers under their admin_id
            const { count: count } = await supabaseClient
              .from('profiles')
              .select('count', { count: 'exact', head: true })
              .eq('role', 'merchandiser')
              .eq('admin_id', userId);
            merchandisersCount = count || 0;
          } else if (userRole === 'manager') {
            // Manager sees only their assigned merchandisers
            const { count: count } = await supabaseClient
              .from('manager_managed_merchandisers')
              .select('count', { count: 'exact', head: true })
              .eq('manager_id', userProfileId);
            merchandisersCount = count || 0;
          }
          
          // First try to get orders for the current month
          let monthlyOrdersData = null;
          let monthlyOrdersCount = 0;
          
          if (userRole === 'admin') {
            // Admin sees all orders under their admin_id
            const { data, count } = await supabaseClient
              .from('orders')
              .select('*, order_items(*)', { count: 'exact' })
              .gte('createdat', firstDayOfMonth)
              .eq('admin_id', userId);
            monthlyOrdersData = data;
            monthlyOrdersCount = count || 0;
          } else if (userRole === 'manager') {
            // Manager sees orders from their assigned merchandisers
            // First get the merchandiser IDs managed by this manager
            const { data: managedMerchandisers } = await supabaseClient
              .from('manager_managed_merchandisers')
              .select('merchandiser_id')
              .eq('manager_id', userProfileId);
            
            if (managedMerchandisers && managedMerchandisers.length > 0) {
              const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
              
              // Get orders from visits by these merchandisers
              const { data: visitsWithOrders, count } = await supabaseClient
                .from('visits')
                .select('*, order_items(*)', { count: 'exact' })
                .gte('createdat', firstDayOfMonth)
                .in('merchandiserid', merchandiserIds);
              
              monthlyOrdersData = visitsWithOrders;
              monthlyOrdersCount = count || 0;
            }
          }
          
          // Calculate monthly revenue using sale_price (including tax)
          let monthlyRevenue = 0;
          if (monthlyOrdersData) {
            for (const order of monthlyOrdersData) {
              if (order.order_items && order.order_items.length > 0) {
                // Calculate revenue from order items using sale_price * quantity (including tax)
                const orderRevenue = order.order_items.reduce((sum: number, item: any) => {
                  // Use sale_price which includes tax
                  return sum + ((item.sale_price || 0) * (item.quantity || 0));
                }, 0);
                monthlyRevenue += orderRevenue;
              } else {
                // Fallback to order total if no items
                monthlyRevenue += (order.total || order.totalamount || 0);
              }
            }
          }
          
          // Also fetch visits with orders in questionnaire_data
          let visitsWithQuestionnaires = null;
          
          if (userRole === 'admin') {
            // Admin sees all visits under their admin_id
            const { data } = await supabaseClient
              .from('visits')
              .select('*')
              .gte('createdat', firstDayOfMonth)
              .eq('admin_id', userId);
            visitsWithQuestionnaires = data;
          } else if (userRole === 'manager') {
            // Manager sees visits from their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                const { data } = await supabaseClient
                  .from('visits')
                  .select('*')
                  .gte('createdat', firstDayOfMonth)
                  .in('merchandiserid', merchandiserIds);
                
                visitsWithQuestionnaires = data;
              }
            }
          }
            
          // Count orders from visits with questionnaire_data
          let visitsWithOrdersCount = 0;
          
          if (visitsWithQuestionnaires) {
            console.log("Found visits with potential orders:", visitsWithQuestionnaires.length);
            for (const visit of visitsWithQuestionnaires) {
              if (visit.questionnaire_data) {
                try {
                  // Parse questionnaire data if it's a string
                  const questionnaire = typeof visit.questionnaire_data === 'string'
                    ? JSON.parse(visit.questionnaire_data)
                    : visit.questionnaire_data;
                  
                  // If there's an order with items, add to revenue
                  if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                    console.log(`Visit ${visit.id} has order data with ${questionnaire.order.items.length} items`);
                    
                    // Count this as an order
                    visitsWithOrdersCount += 1;
                    
                    // Calculate revenue from items
                    const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
                      const salePrice = Number(item.sale_price) || 0;
                      const quantity = Number(item.quantity) || 0;
                      const itemTotal = salePrice * quantity;
                      console.log(`Item: ${item.name}, sale_price: ${salePrice}, quantity: ${quantity}, total: ${itemTotal}`);
                      return sum + itemTotal;
                    }, 0);
                    
                    console.log(`Adding visit order revenue: ${orderRevenue}`);
                    monthlyRevenue += orderRevenue;
                  }
                } catch (e) {
                  console.error("Error processing visit questionnaire data:", e);
                }
              }
            }
          }
          
          // If no monthly orders, get all orders
          let ordersCount = (monthlyOrdersCount || 0) + visitsWithOrdersCount;
          let revenueThisMonth = monthlyRevenue;
          let useMonthlyView = true;
          
          if (monthlyOrdersCount === 0 && visitsWithOrdersCount === 0) {
            console.log("No monthly orders found, fetching all orders");
            useMonthlyView = false;
            
            // Get all orders
            const { data: allOrdersData, count: allOrdersCount } = await supabaseClient
              .from('orders')
              .select('*, order_items(*)', { count: 'exact' })
              .eq('admin_id', userId);
            
            // Calculate total revenue from all orders using sale_price (including tax)
            let totalRevenue = 0;
            if (allOrdersData) {
              for (const order of allOrdersData) {
                if (order.order_items && order.order_items.length > 0) {
                  // Calculate revenue from order items using sale_price * quantity (including tax)
                  const orderRevenue = order.order_items.reduce((sum: number, item: any) => {
                    // Use sale_price which includes tax
                    return sum + ((item.sale_price || 0) * (item.quantity || 0));
                  }, 0);
                  totalRevenue += orderRevenue;
                } else {
                  // Fallback to order total if no items
                  totalRevenue += (order.total || order.totalamount || 0);
                }
              }
            }
            
            // Also fetch all visits with orders
            const { data: allVisitsWithOrders } = await supabaseClient
              .from('visits')
              .select('*')
              .eq('admin_id', userId);
              
            // Count orders from all visits with questionnaire_data
            let allVisitsWithOrdersCount = 0;
            let visitsRevenue = 0;
            
            if (allVisitsWithOrders) {
              for (const visit of allVisitsWithOrders) {
                if (visit.questionnaire_data) {
                  try {
                    // Parse questionnaire data if it's a string
                    const questionnaire = typeof visit.questionnaire_data === 'string'
                      ? JSON.parse(visit.questionnaire_data)
                      : visit.questionnaire_data;
                    
                    // If there's an order with items, add to revenue
                    if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                      // Count this as an order
                      allVisitsWithOrdersCount += 1;
                      
                      // Calculate revenue from items
                      const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
                        const salePrice = Number(item.sale_price) || 0;
                        const quantity = Number(item.quantity) || 0;
                        return sum + (salePrice * quantity);
                      }, 0);
                      
                      visitsRevenue += orderRevenue;
                    }
                  } catch (e) {
                    console.error("Error processing visit questionnaire data:", e);
                  }
                }
              }
            }
            
            ordersCount = (allOrdersCount || 0) + allVisitsWithOrdersCount;
            revenueThisMonth = totalRevenue + visitsRevenue;
          }
          
          // Get active stores count
          let storesCount = 0;
          
          if (userRole === 'admin') {
            // Admin sees all active stores under their admin_id
            const { count: count } = await supabaseClient
              .from('stores')
              .select('count', { count: 'exact', head: true })
              .eq('status', 'active')
              .eq('admin_id', userId);
            storesCount = count || 0;
          } else if (userRole === 'manager') {
            // Manager sees stores visited by their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                // Get unique stores visited by these merchandisers
                const { data: storeVisits } = await supabaseClient
                  .from('visits')
                  .select('storeid')
                  .in('merchandiserid', merchandiserIds);
                
                if (storeVisits) {
                  const uniqueStoreIds = new Set(storeVisits.map(v => v.storeid));
                  storesCount = uniqueStoreIds.size;
                }
              }
            }
          }
          
          // Get visits count for current month
          let visitsCount = 0;
          
          if (userRole === 'admin') {
            // Admin sees all visits under their admin_id
            const { count: count } = await supabaseClient
              .from('visits')
              .select('count', { count: 'exact', head: true })
              .gte('createdat', firstDayOfMonth)
              .eq('admin_id', userId);
            visitsCount = count || 0;
          } else if (userRole === 'manager') {
            // Manager sees visits from their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                const { count: count } = await supabaseClient
                  .from('visits')
                  .select('count', { count: 'exact', head: true })
                  .gte('createdat', firstDayOfMonth)
                  .in('merchandiserid', merchandiserIds);
                
                visitsCount = count || 0;
              }
            }
          }
          
          // Log detailed order counts for debugging
          console.log("Order count details:");
          console.log("- Orders from orders table:", monthlyOrdersCount || 0);
          console.log("- Orders from visits questionnaire:", visitsWithOrdersCount);
          console.log("- Total orders count:", ordersCount);
          
          const dashboardStats = {
            merchandisers: merchandisersCount || 0,
            ordersThisMonth: ordersCount || 0,
            revenueThisMonth: revenueThisMonth,
            activeStores: storesCount || 0,
            visitsThisMonth: visitsCount || 0
          };
          
          setStats(dashboardStats);
          setHasMonthlyOrders(useMonthlyView);
          console.log("Dashboard stats fetched successfully", dashboardStats);
          
          // Generate revenue data for chart based on real orders
          const revenueChartData = [];
          const currentDate = new Date();
          const startDate = new Date(currentDate);
          startDate.setDate(startDate.getDate() - 29); // Last 30 days
          
          // Create a map for dates to easily aggregate
          const revenueByDate = new Map();
          
          // Initialize all dates in the range with zero revenue
          for (let i = 0; i < 30; i++) {
            const date = new Date(startDate);
            date.setDate(date.getDate() + i);
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            revenueByDate.set(dateStr, 0);
          }
          
                  // Process orders from orders table
        if (monthlyOrdersData) {
          for (const order of monthlyOrdersData) {
            const orderDate = new Date(order.createdat);
            const dateStr = orderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            if (revenueByDate.has(dateStr)) {
              let orderRevenue = 0;
              
              if (order.order_items && order.order_items.length > 0) {
                // Calculate revenue from order items
                orderRevenue = order.order_items.reduce((sum: number, item: any) => {
                  return sum + ((item.sale_price || 0) * (item.quantity || 0));
                }, 0);
              } else {
                // Fallback to order total
                orderRevenue = order.total || order.totalamount || 0;
              }
              
              revenueByDate.set(dateStr, revenueByDate.get(dateStr) + orderRevenue);
            }
          }
        }
        
        // Also fetch visits with orders in questionnaire_data for chart data
        let visitsWithOrdersForChart = null;
        
        if (userRole === 'admin') {
          // Admin sees all visits under their admin_id
          const { data } = await supabaseClient
            .from('visits')
            .select('*')
            .gte('createdat', firstDayOfMonth)
            .eq('admin_id', userId);
          visitsWithOrdersForChart = data;
        } else if (userRole === 'manager') {
          // Manager sees visits from their assigned merchandisers
          if (userProfileId) {
            const { data: managedMerchandisers } = await supabaseClient
              .from('manager_managed_merchandisers')
              .select('merchandiser_id')
              .eq('manager_id', userProfileId);
            
            if (managedMerchandisers && managedMerchandisers.length > 0) {
              const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
              
              const { data } = await supabaseClient
                .from('visits')
                .select('*')
                .gte('createdat', firstDayOfMonth)
                .in('merchandiserid', merchandiserIds);
              
              visitsWithOrdersForChart = data;
            }
          }
        }
            
          if (visitsWithOrdersForChart) {
            for (const visit of visitsWithOrdersForChart) {
              if (visit.questionnaire_data) {
                try {
                  // Parse questionnaire data if it's a string
                  const questionnaire = typeof visit.questionnaire_data === 'string'
                    ? JSON.parse(visit.questionnaire_data)
                    : visit.questionnaire_data;
                  
                  // If there's an order with items, add to revenue
                  if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                    const visitDate = new Date(visit.visitdate || visit.createdat);
                    const dateStr = visitDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    
                    if (revenueByDate.has(dateStr)) {
                      // Calculate revenue from items
                      const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
                        const salePrice = Number(item.sale_price) || 0;
                        const quantity = Number(item.quantity) || 0;
                        return sum + (salePrice * quantity);
                      }, 0);
                      
                      revenueByDate.set(dateStr, revenueByDate.get(dateStr) + orderRevenue);
                    }
                  }
                } catch (e) {
                  console.error("Error processing visit questionnaire data:", e);
                }
              }
            }
          }
          
          // Convert map to array for chart
          for (const [date, revenue] of revenueByDate.entries()) {
            revenueChartData.push({
              date,
              revenue
            });
          }
          
          // Sort by date
          revenueChartData.sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return dateA.getTime() - dateB.getTime();
          });
          
          // Add some debugging
          console.log("Revenue chart data:", revenueChartData);
          console.log("Revenue chart data length:", revenueChartData.length);
          
          // Use only real data - no fake data
          setRevenueData(revenueChartData);
          
          // Generate visit data for chart based on real visits
          const visitChartData = [];
          const visitsByDate = new Map();
          const completedVisitsByDate = new Map();
          
          // Initialize all dates in the range with zero visits
          for (let i = 0; i < 30; i++) {
            const date = new Date(startDate);
            date.setDate(date.getDate() + i);
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            visitsByDate.set(dateStr, 0);
            completedVisitsByDate.set(dateStr, 0);
          }
          
          // Fetch all visits for the period
          let allVisits = null;
          
          if (userRole === 'admin') {
            // Admin sees all visits under their admin_id
            const { data } = await supabaseClient
              .from('visits')
              .select('*')
              .gte('createdat', startDate.toISOString())
              .lte('createdat', currentDate.toISOString())
              .eq('admin_id', userId);
            allVisits = data;
          } else if (userRole === 'manager') {
            // Manager sees visits from their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                const { data } = await supabaseClient
                  .from('visits')
                  .select('*')
                  .gte('createdat', startDate.toISOString())
                  .lte('createdat', currentDate.toISOString())
                  .in('merchandiserid', merchandiserIds);
                
                allVisits = data;
              }
            }
          }
          
          if (allVisits) {
            for (const visit of allVisits) {
              const visitDate = new Date(visit.visitdate || visit.createdat);
              const dateStr = visitDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              
              if (visitsByDate.has(dateStr)) {
                visitsByDate.set(dateStr, visitsByDate.get(dateStr) + 1);
                
                if (visit.status === 'completed') {
                  completedVisitsByDate.set(dateStr, completedVisitsByDate.get(dateStr) + 1);
                }
              }
            }
          }
          
          // Convert maps to array for chart
          for (const [date, visits] of visitsByDate.entries()) {
            visitChartData.push({
              date,
              visits,
              completed: completedVisitsByDate.get(date) || 0
            });
          }
          
          // Sort by date
          visitChartData.sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return dateA.getTime() - dateB.getTime();
          });
          
          // Add some debugging for visit data
          console.log("Visit chart data:", visitChartData);
          console.log("Visit chart data length:", visitChartData.length);
          
          // Use only real data - no fake data
          setVisitData(visitChartData);
        } catch (error) {
          console.error("Error fetching dashboard stats:", error);
          // Set default values
          setStats({
            merchandisers: 0,
            ordersThisMonth: 0,
            revenueThisMonth: 0,
            activeStores: 0,
            visitsThisMonth: 0
          });
        }
        
        // Fetch recent visits
        console.log("Fetching recent visits...");
        try {
          // First check if we have any visits in the database
          const { count: visitsCount, error: countError } = await supabaseClient
            .from('visits')
            .select('count', { count: 'exact', head: true })
            .eq('admin_id', userId);
            
          if (countError) {
            throw countError;
          }
          
          console.log(`Total visits count: ${visitsCount}`);
          
          // If we have visits, fetch the most recent ones with store details
          if (visitsCount && visitsCount > 0) {
            let visits = null;
            let visitsError = null;
            
            if (userRole === 'admin') {
              // Admin sees all recent visits under their admin_id
              const result = await supabaseClient
                .from('visits')
                .select(`
                  *,
                  stores:storeid (*)
                `)
                .eq('admin_id', userId)
                .order('createdat', { ascending: false })
                .limit(5);
              visits = result.data;
              visitsError = result.error;
            } else if (userRole === 'manager') {
              // Manager sees recent visits from their assigned merchandisers
              if (userProfileId) {
                const { data: managedMerchandisers } = await supabaseClient
                  .from('manager_managed_merchandisers')
                  .select('merchandiser_id')
                  .eq('manager_id', userProfileId);
                
                if (managedMerchandisers && managedMerchandisers.length > 0) {
                  const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                  
                  const result = await supabaseClient
                    .from('visits')
                    .select(`
                      *,
                      stores:storeid (*)
                    `)
                    .in('merchandiserid', merchandiserIds)
                    .order('createdat', { ascending: false })
                    .limit(5);
                  visits = result.data;
                  visitsError = result.error;
                }
              }
            }
            
            if (visitsError) {
              throw visitsError;
            }
            
            console.log("Recent visits fetched successfully:", visits?.length || 0);
            if (visits && visits.length > 0) {
              console.log("First visit sample:", JSON.stringify(visits[0], null, 2));
            } else {
              console.log("No visits returned despite count > 0");
            }
          
          setRecentVisits(visits || []);
          } else {
            console.log("No visits found in the database");
            setRecentVisits([]);
          }
        } catch (error) {
          console.error("Error fetching recent visits:", error);
          setRecentVisits([]);
        }
        
        // Fetch recent orders
        console.log("Fetching recent orders...");
        try {
          // Get recent visits with questionnaire_data that contains orders
          let visitsWithOrders = null;
          let visitsError = null;
          
          if (userRole === 'admin') {
            // Admin sees all recent visits under their admin_id
            const result = await supabaseClient
              .from('visits')
              .select(`
                *,
                stores:storeid (
                  id,
                  name,
                  contactperson,
                  contactnumber,
                  city,
                  state,
                  address
                )
              `)
              .eq('admin_id', userId)
              .order('createdat', { ascending: false })
              .limit(20); // Fetch more visits to ensure we have enough with orders
            visitsWithOrders = result.data;
            visitsError = result.error;
          } else if (userRole === 'manager') {
            // Manager sees recent visits from their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                const result = await supabaseClient
                  .from('visits')
                  .select(`
                    *,
                    stores:storeid (
                      id,
                      name,
                      contactperson,
                      contactnumber,
                      city,
                      state,
                      address
                    )
                  `)
                  .in('merchandiserid', merchandiserIds)
                  .order('createdat', { ascending: false })
                  .limit(20);
                visitsWithOrders = result.data;
                visitsError = result.error;
              }
            }
          }
          
          if (visitsError) {
            console.error("Error fetching visits with orders:", visitsError);
            throw new Error(`Error fetching visits with orders: ${JSON.stringify(visitsError)}`);
          }
          
          // Process visits to extract orders from questionnaire_data
          const ordersFromVisits = [];
          
          if (visitsWithOrders && visitsWithOrders.length > 0) {
            // Log first visit for debugging
            console.log("Sample visit object:", JSON.stringify(visitsWithOrders[0], null, 2));
            
            for (const visit of visitsWithOrders) {
              if (visit.questionnaire_data) {
                try {
                  // Log the raw questionnaire_data
                  console.log(`Raw questionnaire_data for visit ${visit.id}:`, visit.questionnaire_data);
                  
                  // Parse questionnaire data if it's a string
                  const questionnaire = typeof visit.questionnaire_data === 'string'
                    ? JSON.parse(visit.questionnaire_data)
                    : visit.questionnaire_data;
                  
                  console.log(`Parsed questionnaire for visit ${visit.id}:`, questionnaire);
                  
                  // If there's an order with items in the questionnaire data
                  if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                    // Log the entire order object from questionnaire to see all possible fields
                    console.log(`Order from questionnaire:`, questionnaire.order);
                    
                    // Calculate the total amount from order items
                    let totalAmount = 0;
                    
                    // Convert string values to numbers if needed - many JSON objects might store numbers as strings
                    const getNumericValue = (value: any): number => {
                      if (typeof value === 'number') return value;
                      if (typeof value === 'string') {
                        const parsed = parseFloat(value);
                        return isNaN(parsed) ? 0 : parsed;
                      }
                      return 0;
                    };
                    
                    // First check if totalAmount is directly available in the order
                    if (getNumericValue(questionnaire.order.totalAmount) > 0) {
                      totalAmount = getNumericValue(questionnaire.order.totalAmount);
                      console.log(`Using direct totalAmount: ${totalAmount}`);
                    } else if (getNumericValue(questionnaire.order.total) > 0) {
                      totalAmount = getNumericValue(questionnaire.order.total);
                      console.log(`Using direct total: ${totalAmount}`);
                    } else {
                      // Calculate from items
                      console.log(`Processing order items for visit ${visit.id}, items:`, questionnaire.order.items);
                      
                      for (const item of questionnaire.order.items) {
                        // Try multiple possible fields for price using our numeric helper
                        const itemPrice = 
                          getNumericValue(item.sale_price) || 
                          getNumericValue(item.price) || 
                          getNumericValue(item.mrp) ||
                          getNumericValue(item.rate) || 
                          0;
                        
                        // Try multiple possible fields for quantity using our numeric helper
                        const itemQuantity = 
                          getNumericValue(item.quantity) || 
                          getNumericValue(item.qty) || 
                          1;
                        
                        // Try to get subtotal directly if available
                        const itemSubtotal = 
                          getNumericValue(item.subtotal) ||
                          getNumericValue(item.total);
                        
                        // Use subtotal directly or calculate it
                        const itemTotal = itemSubtotal || (itemPrice * itemQuantity);
                        totalAmount += itemTotal;
                        
                        console.log(`Item: ${item.product_id || item.name || 'unknown'}, Price: ${itemPrice}, Qty: ${itemQuantity}, Total: ${itemTotal}`);
                      }
                    }
                    
                    console.log(`Final calculated total for visit ${visit.id}: ₹${totalAmount}`);
                    
                    // Only process if we have a valid amount
                    if (totalAmount <= 0) {
                      console.log(`Visit ${visit.id} has no valid order amount, skipping`);
                      return []; // Skip this visit
                    }
                    
                    // Create an order object from the questionnaire data
                    const order = {
                      id: `visit-${visit.id}`,
                      storeid: visit.storeid,
                      visit_id: visit.id,
                      totalamount: totalAmount,
                      payment_method: questionnaire.order.payment_method || questionnaire.order.paymentMethod || 'unknown',
                      status: questionnaire.order.status || 'completed',
                      createdat: visit.createdat,
                      updatedat: visit.updatedat,
                      stores: visit.stores,
                      order_items: questionnaire.order.items
                    };
                    
                    // Add all orders now, even with zero amount for debugging
                    ordersFromVisits.push(order);
                    console.log(`Added order from visit ${visit.id} with amount ₹${totalAmount}`);
                  }
                } catch (parseError) {
                  console.error("Error parsing questionnaire data:", parseError);
                }
              }
            }
          }
          
          console.log("Orders from visits count:", ordersFromVisits.length);
          if (ordersFromVisits.length > 0) {
            console.log("First order sample:", ordersFromVisits[0]);
          } else {
            console.log("No orders found in visits");
          }
          
          // Take only the 10 most recent orders
          setRecentOrders(ordersFromVisits.slice(0, 10) as OrderWithStore[]);
          console.log("Recent orders processed successfully");
        } catch (error) {
          console.error("Error processing recent orders:", error);
          setRecentOrders([]);
        }
        
        // Fetch all visits and orders for merchandiser performance metrics
        console.log("Fetching all visits and orders for merchandiser metrics...");
        try {
          let allVisits = [];
          let allOrders = [];
          
          if (userRole === 'admin') {
            // Admin sees all visits and orders under their admin_id
            const { data: visits, error: allVisitsError } = await supabaseClient
              .from('visits')
              .select('*')
              .eq('admin_id', userId);
              
            if (allVisitsError) {
              throw allVisitsError;
            }
            
            const { data: orders, error: allOrdersError } = await supabaseClient
              .from('orders')
              .select('*')
              .eq('admin_id', userId);
              
            if (allOrdersError) {
              throw allOrdersError;
            }
            
            allVisits = visits || [];
            allOrders = orders || [];
          } else if (userRole === 'manager') {
            // Manager sees visits and orders from their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                const { data: visits } = await supabaseClient
                  .from('visits')
                  .select('*')
                  .in('merchandiserid', merchandiserIds);
                
                const { data: orders } = await supabaseClient
                  .from('orders')
                  .select('*')
                  .in('merchandiserid', merchandiserIds);
                
                allVisits = visits || [];
                allOrders = orders || [];
              }
            }
          }
          
          console.log(`Fetched ${allVisits?.length || 0} total visits and ${allOrders?.length || 0} total orders`);
          
          // Store these for the merchandiser performance metrics
          setAllVisits(allVisits);
          setAllOrders(allOrders);
        } catch (error) {
          console.error("Error fetching all visits and orders:", error);
          setAllVisits([]);
          setAllOrders([]);
        }
        
        // Fetch merchandisers
        console.log("Fetching merchandisers...");
        try {
          let merchandisersData = [];
          
          if (userRole === 'admin') {
            // Admin sees all merchandisers under their admin_id
            const { data, error: merchandisersError } = await supabaseClient
              .from('profiles')
              .select('*')
              .eq('role', 'merchandiser')
              .eq('admin_id', userId);

            if (merchandisersError) {
              throw merchandisersError;
            }
            
            merchandisersData = data || [];
          } else if (userRole === 'manager') {
            // Manager sees only their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers, error: mmError } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (mmError) {
                throw mmError;
              }
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                const { data, error: profilesError } = await supabaseClient
                  .from('profiles')
                  .select('*')
                  .in('id', merchandiserIds);
                
                if (profilesError) {
                  throw profilesError;
                }
                
                merchandisersData = data || [];
              }
            }
          }

          console.log("Merchandisers data with region:", merchandisersData);
          setMerchandisers(merchandisersData);
          console.log("Merchandisers fetched successfully:", merchandisersData?.length || 0);
        } catch (error) {
          console.error("Error fetching merchandisers:", error);
          setMerchandisers([]);
        }
        
        // Fetch active stores
        console.log("Fetching active stores...");
        try {
          let storesData = [];
          
          if (userRole === 'admin') {
            // Admin sees all active stores under their admin_id
            const { data, error: storesError } = await supabaseClient
              .from('stores')
              .select('*')
              .eq('status', 'active')
              .eq('admin_id', userId);
            
            if (storesError) {
              throw storesError;
            }
            
            storesData = data || [];
          } else if (userRole === 'manager') {
            // Manager sees stores visited by their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                // Get unique stores visited by these merchandisers
                const { data: storeVisits } = await supabaseClient
                  .from('visits')
                  .select('storeid')
                  .in('merchandiserid', merchandiserIds);
                
                if (storeVisits && storeVisits.length > 0) {
                  const uniqueStoreIds = [...new Set(storeVisits.map(v => v.storeid))];
                  
                  // Fetch store details for these store IDs
                  const { data: stores, error: storesError } = await supabaseClient
                    .from('stores')
                    .select('*')
                    .in('id', uniqueStoreIds)
                    .eq('status', 'active');
                  
                  if (storesError) {
                    throw storesError;
                  }
                  
                  storesData = stores || [];
                }
              }
            }
          }
          
          setActiveStores(storesData);
          console.log("Active stores fetched successfully:", storesData?.length || 0);
        } catch (error) {
          console.error("Error fetching active stores:", error);
          setActiveStores([]);
        }
        
        // Check monthly orders
        console.log("Checking monthly orders...");
        try {
          // Get current month's first day
          const now = new Date();
          const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
          
          let monthlyOrdersCount = 0;
          let visitsWithOrders = null;
          
          if (userRole === 'admin') {
            // Admin checks all orders and visits under their admin_id
            const { count: count } = await supabaseClient
              .from('orders')
              .select('count', { count: 'exact', head: true })
              .gte('createdat', firstDayOfMonth)
              .eq('admin_id', userId);
            monthlyOrdersCount = count || 0;
            
            const { data: visits } = await supabaseClient
              .from('visits')
              .select('questionnaire_data')
              .gte('createdat', firstDayOfMonth)
              .eq('admin_id', userId);
            visitsWithOrders = visits;
          } else if (userRole === 'manager') {
            // Manager checks orders and visits from their assigned merchandisers
            if (userProfileId) {
              const { data: managedMerchandisers } = await supabaseClient
                .from('manager_managed_merchandisers')
                .select('merchandiser_id')
                .eq('manager_id', userProfileId);
              
              if (managedMerchandisers && managedMerchandisers.length > 0) {
                const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
                
                // Check orders from visits by these merchandisers
                const { data: visits } = await supabaseClient
                  .from('visits')
                  .select('questionnaire_data')
                  .gte('createdat', firstDayOfMonth)
                  .in('merchandiserid', merchandiserIds);
                visitsWithOrders = visits;
              }
            }
          }
            
          // Count visits with orders
          let visitsWithOrdersCount = 0;
          if (visitsWithOrders) {
            for (const visit of visitsWithOrders) {
              if (visit.questionnaire_data) {
                try {
                  const questionnaire = typeof visit.questionnaire_data === 'string'
                    ? JSON.parse(visit.questionnaire_data)
                    : visit.questionnaire_data;
                    
                  if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                    visitsWithOrdersCount++;
                  }
                } catch (e) {
                  console.error("Error parsing questionnaire data:", e);
                }
              }
            }
          }
          
          // Set hasMonthlyOrders based on total count
          const hasMonthly = (monthlyOrdersCount || 0) + visitsWithOrdersCount > 0;
          setHasMonthlyOrders(hasMonthly);
          console.log("Monthly orders check successful:", hasMonthly);
        } catch (error) {
          console.error("Error checking monthly orders:", error);
          // Continue with default value
        }
        
        console.log("Dashboard data fetching complete");
      } catch (error) {
        console.error("Error in dashboard initialization:", error);
        setError("Failed to load dashboard data. Please refresh the page.");
      } finally {
        setIsLoading(false);
      }
    }
    
    initializeAndFetchData();
  }, [user, authLoading]);

  // Set chart data as fetched after initial load
  useEffect(() => {
    if (!isLoading && user) {
      setChartDataFetched(true);
    }
  }, [isLoading, user]);

  // Regenerate chart data when filters change
  useEffect(() => {
    if (!chartDataFetched || !user) return;
    
    const generateChartData = async () => {
      console.log("Regenerating chart data with filters:", filters);
      
      try {
        const supabaseClient = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const userId = user.id;
        
        // Get user role and profile ID for role-based filtering
        let userRole = 'admin'; // Default to admin
        let userProfileId = null;
        
        try {
          const profileResponse = await fetch(`/api/profiles/${userId}`);
          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            userRole = profileData.role || 'admin';
            userProfileId = profileData.id;
          }
        } catch (error) {
          console.error("Error getting user profile for chart data:", error);
        }
        
        // Get date range from filters
        const startDate = filters.dateRange?.from || startOfMonth(new Date());
        const endDate = filters.dateRange?.to || endOfMonth(new Date());
        
        console.log("Chart data date range:", startDate, "to", endDate);
        
        // Generate revenue data for chart based on filtered date range
        const revenueChartData = [];
        const revenueByDate = new Map();
        
        // Initialize all dates in the range with zero revenue
        const currentDate = new Date(startDate);
        const endDateTime = new Date(endDate);
        
        while (currentDate <= endDateTime) {
          const dateStr = currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          revenueByDate.set(dateStr, 0);
          currentDate.setDate(currentDate.getDate() + 1);
        }
        
        // Process orders from orders table within date range
        let ordersData = null;
        let visitsData = null;
        
        if (userRole === 'admin') {
          // Admin sees all orders and visits under their admin_id
          const { data: orders } = await supabaseClient
            .from('orders')
            .select('*, order_items(*)')
            .gte('createdat', startDate.toISOString())
            .lte('createdat', endDate.toISOString())
            .eq('admin_id', userId);
          ordersData = orders;
          
          const { data: visits } = await supabaseClient
            .from('visits')
            .select('*')
            .gte('createdat', startDate.toISOString())
            .lte('createdat', endDate.toISOString())
            .eq('admin_id', userId);
          visitsData = visits;
        } else if (userRole === 'manager') {
          // Manager sees orders and visits from their assigned merchandisers
          if (userProfileId) {
            const { data: managedMerchandisers } = await supabaseClient
              .from('manager_managed_merchandisers')
              .select('merchandiser_id')
              .eq('manager_id', userProfileId);
            
            if (managedMerchandisers && managedMerchandisers.length > 0) {
              const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
              
              // Get visits from these merchandisers
              const { data: visits } = await supabaseClient
                .from('visits')
                .select('*')
                .gte('createdat', startDate.toISOString())
                .lte('createdat', endDate.toISOString())
                .in('merchandiserid', merchandiserIds);
              visitsData = visits;
              
              // For managers, we'll focus on visits with orders rather than direct orders
              ordersData = [];
            }
          }
        }
        
        if (ordersData) {
          for (const order of ordersData) {
            const orderDate = new Date(order.createdat);
            const dateStr = orderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            if (revenueByDate.has(dateStr)) {
              let orderRevenue = 0;
              
              if (order.order_items && order.order_items.length > 0) {
                orderRevenue = order.order_items.reduce((sum: number, item: any) => {
                  return sum + ((item.sale_price || 0) * (item.quantity || 0));
                }, 0);
              } else {
                orderRevenue = order.total || order.totalamount || 0;
              }
              
              revenueByDate.set(dateStr, revenueByDate.get(dateStr) + orderRevenue);
            }
          }
        }
        
        if (visitsData) {
          for (const visit of visitsData) {
            if (visit.questionnaire_data) {
              try {
                const questionnaire = typeof visit.questionnaire_data === 'string'
                  ? JSON.parse(visit.questionnaire_data)
                  : visit.questionnaire_data;
                
                if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                  const visitDate = new Date(visit.visitdate || visit.createdat);
                  const dateStr = visitDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                  
                  if (revenueByDate.has(dateStr)) {
                    const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
                      const salePrice = Number(item.sale_price) || 0;
                      const quantity = Number(item.quantity) || 0;
                      return sum + (salePrice * quantity);
                    }, 0);
                    
                    revenueByDate.set(dateStr, revenueByDate.get(dateStr) + orderRevenue);
                  }
                }
              } catch (e) {
                console.error("Error processing visit questionnaire data:", e);
              }
            }
          }
        }
        
        // Convert map to array for chart
        for (const [date, revenue] of revenueByDate.entries()) {
          revenueChartData.push({ date, revenue });
        }
        
        // Sort by date
        revenueChartData.sort((a, b) => {
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          return dateA.getTime() - dateB.getTime();
        });
        
        setRevenueData(revenueChartData);
        console.log("Updated revenue chart data:", revenueChartData);
        
        // Generate visit data for chart based on filtered date range
        const visitChartData = [];
        const visitsByDate = new Map();
        const completedVisitsByDate = new Map();
        
        // Initialize all dates in the range with zero visits
        const visitStartDate = new Date(startDate);
        const visitEndDate = new Date(endDate);
        
        while (visitStartDate <= visitEndDate) {
          const dateStr = visitStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          visitsByDate.set(dateStr, 0);
          completedVisitsByDate.set(dateStr, 0);
          visitStartDate.setDate(visitStartDate.getDate() + 1);
        }
        
        // Process visits within date range
        if (visitsData) {
          for (const visit of visitsData) {
            const visitDate = new Date(visit.visitdate || visit.createdat);
            const dateStr = visitDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            if (visitsByDate.has(dateStr)) {
              visitsByDate.set(dateStr, visitsByDate.get(dateStr) + 1);
              
              if (visit.status === 'completed') {
                completedVisitsByDate.set(dateStr, completedVisitsByDate.get(dateStr) + 1);
              }
            }
          }
        }
        
        // Convert maps to array for chart
        for (const [date, visits] of visitsByDate.entries()) {
          visitChartData.push({
            date,
            visits,
            completed: completedVisitsByDate.get(date) || 0
          });
        }
        
        // Sort by date
        visitChartData.sort((a, b) => {
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          return dateA.getTime() - dateB.getTime();
        });
        
        setVisitData(visitChartData);
        console.log("Updated visit chart data:", visitChartData);
        
      } catch (error) {
        console.error("Error regenerating chart data:", error);
      }
    };
    
    generateChartData();
  }, [filters, chartDataFetched, user]);

  // Update locations list when activeStores changes
  useEffect(() => {
    if (activeStores.length > 0) {
      // Extract unique locations (cities) from stores with normalization
      const cityMap = new Map(); // Map to store normalized city name to display name
      
      activeStores.forEach(store => {
        if (store.city) {
          // Normalize city name: trim spaces, convert to lowercase
          const normalizedCity = store.city.trim().toLowerCase();
          
          // Use a consistent display name (first occurrence with proper capitalization)
          if (!cityMap.has(normalizedCity)) {
            // Capitalize first letter of each word for display
            const displayName = store.city.trim().split(' ')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join(' ');
            
            cityMap.set(normalizedCity, displayName);
          }
        }
      });
      
      // Convert map to sorted array of display names
      const uniqueLocations = Array.from(cityMap.values()).sort();
      
      setLocations(['all', ...uniqueLocations]);
    }
  }, [activeStores]);
  
  // Update beats list to handle regions when activeStores changes
  useEffect(() => {
    if (activeStores.length > 0) {
      // Extract unique regions from stores
      const regionMap = new Map(); // Map to store normalized region name to display name
      
      activeStores.forEach(store => {
        if (store.beat) {
          // Normalize region name: trim spaces, convert to lowercase
          const normalizedRegion = store.beat.trim().toLowerCase();
          
          // Use a consistent display name (first occurrence with proper capitalization)
          if (!regionMap.has(normalizedRegion)) {
            // Capitalize first letter of each word for display
            const displayName = store.beat.trim().split(' ')
              .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join(' ');
            
            regionMap.set(normalizedRegion, displayName);
          }
        }
      });
      
      // Convert map to sorted array of display names
      const uniqueRegions = Array.from(regionMap.values()).sort();
      
      setBeats(['all', ...uniqueRegions]);
    }
  }, [activeStores]);
  
  // Apply filters to data
  const filteredVisits = allVisits.filter(visit => {
    // Filter by date range
    if (filters.dateRange?.from && filters.dateRange?.to) {
      const visitDate = visit.visitdate ? parseISO(visit.visitdate) : null;
      if (visitDate && !isWithinInterval(visitDate, { 
        start: filters.dateRange.from, 
        end: filters.dateRange.to 
      })) {
        return false;
      }
    }
    
    // Filter by merchandiser
    if (filters.merchandiser !== 'all' && visit.merchandiserid !== filters.merchandiser) {
      return false;
    }
    
    // Filter by location and region (need to join with store data)
    if (filters.location !== 'all' || filters.beat !== 'all') {
      const store = activeStores.find(s => s.id === visit.storeid);
      if (!store) return false;
      
      if (filters.location !== 'all') {
        // Normalize city names for case-insensitive comparison
        const storeCity = (store.city || '').trim().toLowerCase();
        const filterCity = filters.location.trim().toLowerCase();
        
        // Debug log
        console.log(`Visit ${visit.id} - Store: ${store.name}, City: ${store.city}, Normalized: ${storeCity}, Filter: ${filterCity}, Match: ${storeCity === filterCity}`);
        
        if (storeCity !== filterCity) {
          return false;
        }
      }
      
      if (filters.beat !== 'all') {
        // Normalize region names for case-insensitive comparison
        const storeRegion = (store.beat || '').trim().toLowerCase();
        const filterRegion = filters.beat.trim().toLowerCase();
        
        if (storeRegion !== filterRegion) {
          return false;
        }
      }
    }
    
    return true;
  });
  
  // Extract orders from filtered visits' questionnaire_data ONLY
  const filteredOrders = filteredVisits
    .filter(visit => visit.questionnaire_data)
    .flatMap(visit => {
      try {
        // Parse questionnaire data if it's a string
        const questionnaire = typeof visit.questionnaire_data === 'string'
          ? JSON.parse(visit.questionnaire_data)
          : visit.questionnaire_data;
        
        // If there's an order with items, create an order object
        if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
          // Debug log for orders
          console.log(`Found order in visit ${visit.id}, merchandiser: ${visit.merchandiserid}, items: ${questionnaire.order.items.length}`);
          
          const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
            const salePrice = Number(item.sale_price) || 0;
            const quantity = Number(item.quantity) || 0;
            return sum + (salePrice * quantity);
          }, 0);
          
          // Create a synthetic order object with necessary properties
          return [{
            id: `visit-order-${visit.id}`,
            visit_id: visit.id,
            merchandiserid: visit.merchandiserid,
            storeid: visit.storeid,
            createdat: visit.visitdate || visit.createdat,
            totalamount: orderRevenue,
            status: 'completed',
            payment_status: 'paid',
            payment_method: questionnaire.order.paymentMethod || 'cash',
            isFromQuestionnaire: true
          }];
        }
      } catch (e) {
        console.error("Error processing visit questionnaire data:", e);
      }
      return []; // Return empty array if no order or error
    });
  
  // Calculate filtered stats with ONLY orders from questionnaire_data
  const filteredStats = {
    merchandisers: filters.merchandiser === 'all' ? stats.merchandisers : 1,
    ordersThisMonth: filteredOrders.length,
    revenueThisMonth: filteredOrders.reduce((sum, order) => sum + (order.totalamount || 0), 0),
    activeStores: filters.location === 'all' && filters.beat === 'all' 
      ? stats.activeStores 
      : new Set(filteredVisits.map(v => v.storeid)).size,
    visitsThisMonth: filteredVisits.length
  };
  
  // Debug log for filter results
  console.log(`Filter Summary - Location: ${filters.location}, Merchandiser: ${filters.merchandiser}, Beat: ${filters.beat}`);
  console.log(`Filtered Visits: ${filteredVisits.length}/${allVisits.length}, Filtered Orders: ${filteredOrders.length}`);
  if (filters.merchandiser !== 'all') {
    const merchandiser = merchandisers.find(m => m.id === filters.merchandiser);
    console.log(`Selected Merchandiser: ${merchandiser?.fullname || 'Unknown'}`);
  }
  
  // Also filter recent visits and orders for the "Recent Activities" tab
  const filteredRecentVisits = recentVisits.filter(visit => {
    // Filter by date range
    if (filters.dateRange?.from && filters.dateRange?.to) {
      const visitDate = visit.visitdate ? parseISO(visit.visitdate) : null;
      if (visitDate && !isWithinInterval(visitDate, { 
        start: filters.dateRange.from, 
        end: filters.dateRange.to 
      })) {
        return false;
      }
    }
    
    // Filter by merchandiser
    if (filters.merchandiser !== 'all' && visit.merchandiserid !== filters.merchandiser) {
      return false;
    }
    
    // Filter by location and region
    if (filters.location !== 'all' || filters.beat !== 'all') {
      if (!visit.stores) return false;
      
      if (filters.location !== 'all') {
        // Normalize city names for case-insensitive comparison
        const storeCity = (visit.stores.city || '').trim().toLowerCase();
        const filterCity = filters.location.trim().toLowerCase();
        
        if (storeCity !== filterCity) {
          return false;
        }
      }
      
      if (filters.beat !== 'all') {
        // Normalize region names for case-insensitive comparison
        const storeRegion = (visit.stores.beat || '').trim().toLowerCase();
        const filterRegion = filters.beat.trim().toLowerCase();
        
        if (storeRegion !== filterRegion) {
          return false;
        }
      }
    }
    
    return true;
  });

  // Add debug logs to check if orders are being filtered properly
  // Define filteredRecentOrders with proper debugging
  const filteredRecentOrders = useMemo(() => {
    console.log("Filtering recent orders with filters:", filters);
    console.log("Original recent orders:", recentOrders);
    
    if (!recentOrders) return [];
    
    return recentOrders.filter(order => {
      // Check if the order has a valid date for filtering
      const orderDate = order.createdat ? new Date(order.createdat) : null;
      
      // Date range filter
      const dateInRange = !orderDate || !filters.dateRange?.from || !filters.dateRange?.to || 
        (orderDate >= filters.dateRange.from && orderDate <= filters.dateRange.to);
      
      // Get store data for location filtering
      const storeData = order.stores || {};
      
      // Location filter
      const locationMatches = filters.location === 'all' || 
        (storeData.city && storeData.city.toLowerCase() === filters.location.toLowerCase());
      
      // Region filter
      const regionMatches = filters.beat === 'all' || 
        (storeData.beat && storeData.beat.toLowerCase() === filters.beat.toLowerCase());
      
      // Merchandiser filter - need to check if order is linked to a visit by this merchandiser
      let merchandiserMatches = filters.merchandiser === 'all';
      
      // If merchandiser filter is active, check if this order is from a visit by this merchandiser
      if (!merchandiserMatches && order.visit_id) {
        // Find the visit
        const visit = allVisits.find(v => v.id === order.visit_id);
        if (visit) {
          merchandiserMatches = visit.merchandiserid === filters.merchandiser;
        }
      }
      
      const shouldInclude = dateInRange && locationMatches && regionMatches && merchandiserMatches;
      
      if (!shouldInclude) {
        console.log(`Order ${order.id} filtered out: date=${dateInRange}, location=${locationMatches}, region=${regionMatches}, merchandiser=${merchandiserMatches}`);
      }
      
      return shouldInclude;
    });
  }, [recentOrders, filters, allVisits]);
  
  // Reset filters
  const resetFilters = () => {
    setFilters({
      location: "all",
      merchandiser: "all",
      beat: "all",
      dateRange: {
        from: startOfMonth(new Date()),
        to: endOfMonth(new Date())
      }
    });
  };

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        <p className="ml-3 text-lg">Loading authentication...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <p className="text-lg">Please log in to access the dashboard</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        <p className="ml-3 text-lg">Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center h-[60vh]">
        <p className="text-lg text-red-500 mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-4 py-2 bg-primary text-white rounded-md"
        >
          Refresh Page
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="mr-2 h-4 w-4" />
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </Button>
      </div>
      
      {showFilters && (
        <MagicCard enableBorderGlow={true} glowColor="99, 102, 241" clickEffect={true}>
          <Card className="mb-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Filter Dashboard Data</CardTitle>
            </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Date Range</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left text-sm">
                      <Calendar className="mr-2 h-4 w-4" />
                      {filters.dateRange?.from ? (
                        filters.dateRange.to ? (
                          <>
                            {format(filters.dateRange.from, "MMM d, yyyy")} - {format(filters.dateRange.to, "MMM d, yyyy")}
                          </>
                        ) : (
                          format(filters.dateRange.from, "MMM d, yyyy")
                        )
                      ) : (
                        <span>Select date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="range"
                      selected={filters.dateRange}
                      onSelect={(range) => setFilters({...filters, dateRange: range})}
                      initialFocus
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-1 block">Location</label>
                <Select 
                  value={filters.location} 
                  onValueChange={(value) => setFilters({...filters, location: value})}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location) => (
                      <SelectItem key={location} value={location}>
                        {location === 'all' ? 'All Locations' : location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-1 block">Merchandiser</label>
                <Select 
                  value={filters.merchandiser} 
                  onValueChange={(value) => setFilters({...filters, merchandiser: value})}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select merchandiser" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Merchandisers</SelectItem>
                    {merchandisers.map((merchandiser) => (
                      <SelectItem key={merchandiser.id} value={merchandiser.id}>
                        {merchandiser.fullname || merchandiser.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={resetFilters} className="mr-2">
                Reset Filters
              </Button>
              <Button onClick={() => setShowFilters(false)}>
                Apply Filters
              </Button>
            </div>
          </CardContent>
        </Card>
        </MagicCard>
      )}
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Merchandisers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{filteredStats.merchandisers}</div>
              <p className="text-xs text-muted-foreground">
                Active merchandisers across all regions
              </p>
            </CardContent>
          </Card>
        </MagicCard>
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="16, 185, 129" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{filteredStats.ordersThisMonth}</div>
              <p className="text-xs text-muted-foreground flex items-center">
                    <ArrowUp className="mr-1 h-3 w-3 text-green-500" />
                New orders this month
              </p>
            </CardContent>
          </Card>
        </MagicCard>
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Stores</CardTitle>
              <StoreIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{filteredStats.activeStores}</div>
              <p className="text-xs text-muted-foreground">
                Stores with active status
              </p>
            </CardContent>
          </Card>
        </MagicCard>
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="139, 92, 246" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <BarChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{filteredStats.revenueThisMonth.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground flex items-center">
                    <ArrowUp className="mr-1 h-3 w-3 text-green-500" />
                Revenue this month
              </p>
            </CardContent>
          </Card>
        </MagicCard>
      </div>

      <div className="space-y-4">
        <SlideTabs 
          tabs={tabs}
          selectedTab={selectedTabIndex}
          onTabChange={(index) => setActiveTab(tabValues[index])}
          className="mb-6"
        />
        
        <Tabs value={activeTab} className="space-y-4">
        
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <MagicCard enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Overview</CardTitle>
                </CardHeader>
              <CardContent className="p-4">

                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }} 
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7EB' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tickFormatter={(value) => `₹${value}`}
                    />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <Tooltip 
                      formatter={(value) => [`₹${value}`, 'Revenue']}
                      labelStyle={{ fontWeight: 'bold' }}
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        borderRadius: '0.375rem',
                        border: '1px solid #E5E7EB',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#8884d8" 
                      fillOpacity={1} 
                      fill="url(#colorRevenue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            </MagicCard>
            
          <MagicCard enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
            <Card>
            <CardHeader>
              <CardTitle>Monthly Visit Statistics</CardTitle>
            </CardHeader>
            <CardContent className="p-4">

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="font-semibold text-lg mb-2">Total Visits This Month</div>
                    <div className="text-3xl font-bold">{filteredStats.visitsThisMonth}</div>
                  <div className="mt-4 font-semibold text-lg mb-2">Visit Completion Rate</div>
                  <div className="text-3xl font-bold">
                    {recentVisits.filter(visit => visit.status === 'completed').length > 0
                      ? `${Math.round((recentVisits.filter(visit => visit.status === 'completed').length / recentVisits.length) * 100)}%`
                      : '0%'
                    }
                  </div>
                </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={visitData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <XAxis 
                        dataKey="date" 
                        tick={{ fontSize: 10 }} 
                        tickLine={false}
                        axisLine={{ stroke: '#E5E7EB' }}
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                        tickLine={false}
                        axisLine={{ stroke: '#E5E7EB' }}
                        width={25}
                      />
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <Tooltip 
                        formatter={(value) => [value, 'Visits']}
                        labelStyle={{ fontWeight: 'bold' }}
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          borderRadius: '0.375rem',
                          border: '1px solid #E5E7EB',
                          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                        }}
                      />
                      <Legend 
                        verticalAlign="top" 
                        height={36} 
                        formatter={(value) => {
                          if (value === 'visits') return 'Total Visits';
                          if (value === 'completed') return 'Completed Visits';
                          return value;
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="visits" 
                        stroke="#4f46e5" 
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                        name="visits"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="completed" 
                        stroke="#10b981" 
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                        name="completed"
                      />
                    </LineChart>
                  </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          </MagicCard>
          </div>
        </TabsContent>
        
        <TabsContent value="recent" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <MagicCard enableBorderGlow={true} glowColor="236, 72, 153" clickEffect={true}>
              <Card>
                <CardHeader>
                  <CardTitle>Recent Visits</CardTitle>
                </CardHeader>
              <CardContent className="p-4">
                {filteredRecentVisits.length > 0 ? (
                  <div className="space-y-4">
                    {filteredRecentVisits.map((visit) => (
                      <div key={visit.id} className="border rounded-md p-3">
                        <div className="font-semibold">{visit.stores?.name || 'Unknown Store'}</div>
                        <div className="text-sm text-muted-foreground flex items-center">
                          <MapPin className="mr-1 h-3 w-3" /> 
                          {visit.stores?.city || 'Unknown'}, {visit.stores?.state || 'Unknown'}
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <div className="text-sm">
                            {new Date(visit.visitdate || '').toLocaleDateString()}
                          </div>
                          <div 
                            className={`text-xs rounded-full px-2 py-1 ${
                              visit.status === 'completed' 
                                ? 'bg-green-100 text-green-800' 
                                : visit.status === 'in-progress' 
                                ? 'bg-blue-100 text-blue-800'
                                : visit.status === 'cancelled'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {visit.status || 'pending'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-6">No recent visits found</div>
                )}
              </CardContent>
            </Card>
            </MagicCard>
            
            <MagicCard enableBorderGlow={true} glowColor="14, 165, 233" clickEffect={true}>
              <Card>
                <CardHeader>
                  <CardTitle>Recent Orders</CardTitle>
                </CardHeader>
              <CardContent className="p-4">
                {filteredRecentOrders.length > 0 ? (
                  <div className="space-y-4">
                    {filteredRecentOrders.map((order) => {
                      // Debug the store data for this order
                      console.log(`Order ${order.id} store data:`, order.stores);
                      
                      // Find the corresponding visit to get location if not available in order
                      let storeCity = order.stores?.city;
                      let storeState = order.stores?.state;
                      
                      // If location is missing in order.stores, try to find it from visits
                      if ((!storeCity || !storeState) && order.visit_id) {
                        const relatedVisit = allVisits.find(v => v.id === order.visit_id);
                        if (relatedVisit && relatedVisit.storeid) {
                          const visitStore = activeStores.find(s => s.id === relatedVisit.storeid);
                          if (visitStore) {
                            storeCity = visitStore.city || storeCity;
                            storeState = visitStore.state || storeState;
                          }
                        }
                      }
                      
                      return (
                      <div key={order.id} className="border rounded-md p-3">
                        <div className="font-semibold">{order.stores?.name || 'Unknown Store'}</div>
                        <div className="text-sm text-muted-foreground flex items-center">
                          <MapPin className="mr-1 h-3 w-3" /> 
                            {storeCity || 'Unknown'}, {storeState || 'Unknown'}
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <div className="text-sm font-medium">
                            ₹{order.totalamount ? order.totalamount.toFixed(2) : '0.00'}
                          </div>
                          <div 
                            className={`text-xs rounded-full px-2 py-1 ${
                              order.status === 'completed' 
                                ? 'bg-green-100 text-green-800' 
                                : order.status === 'processing' 
                                ? 'bg-blue-100 text-blue-800'
                                : order.status === 'cancelled'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {order.status || 'pending'}
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-6">No recent orders found</div>
                )}
              </CardContent>
            </Card>
            </MagicCard>
          </div>
        </TabsContent>
        
        <TabsContent value="merchandisers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Merchandiser Performance Metrics</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-6">
              {merchandisers.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={300}>
                      <RechartsBarChart
                        data={merchandisers
                          // Filter merchandisers based on current filter
                          .filter(m => filters.merchandiser === 'all' || m.id === filters.merchandiser)
                          .map(m => {
                            // Count filtered visits by this merchandiser
                            const merchandiserVisits = filteredVisits.filter(visit => visit.merchandiserid === m.id);
                            const visitsCount = merchandiserVisits.length;
                            
                            // Count filtered orders by this merchandiser
                            let ordersCount = filteredOrders.filter(order => 
                              order.visit_id && merchandiserVisits.some(visit => visit.id === order.visit_id)
                            ).length;
                            
                            // Calculate revenue from filtered orders
                            let revenue = 0;
                            
                            // Add revenue from filtered orders
                            filteredOrders.filter(order => 
                              order.visit_id && merchandiserVisits.some(visit => visit.id === order.visit_id)
                            ).forEach(order => {
                              revenue += (order.totalamount || 0);
                            });
                            
                            return {
                              name: m.fullname || m.email?.split('@')[0] || 'Unknown',
                              visits: visitsCount,
                              orders: ordersCount,
                              revenue: revenue
                            };
                          })
                        }
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis 
                          dataKey="name" 
                          tick={{ fontSize: 12 }}
                          tickLine={false}
                          axisLine={{ stroke: '#E5E7EB' }}
                        />
                        <YAxis 
                          yAxisId="left"
                          orientation="left"
                          tick={{ fontSize: 12 }}
                          tickLine={false}
                          axisLine={{ stroke: '#E5E7EB' }}
                          label={{ value: 'Visits/Orders', angle: -90, position: 'insideLeft' }}
                        />
                        <YAxis 
                          yAxisId="right"
                          orientation="right"
                          tick={{ fontSize: 12 }}
                          tickLine={false}
                          axisLine={{ stroke: '#E5E7EB' }}
                          tickFormatter={(value) => `₹${value/1000}k`}
                          label={{ value: 'Revenue (₹)', angle: 90, position: 'insideRight' }}
                        />
                        <Tooltip 
                          formatter={(value, name) => {
                            if (name === 'revenue') return [`₹${value}`, 'Revenue'];
                            return [value, String(name).charAt(0).toUpperCase() + String(name).slice(1)];
                          }}
                          labelStyle={{ fontWeight: 'bold' }}
                          contentStyle={{ 
                            backgroundColor: 'white', 
                            borderRadius: '0.375rem',
                            border: '1px solid #E5E7EB',
                            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                          }}
                        />
                        <Legend />
                        <Bar yAxisId="left" dataKey="visits" fill="#8884d8" name="Visits" />
                        <Bar yAxisId="left" dataKey="orders" fill="#82ca9d" name="Orders" />
                        <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#ff7300" name="Revenue" />
                      </RechartsBarChart>
                    </ResponsiveContainer>
                    
                    {merchandisers
                      // Filter merchandisers based on current filter
                      .filter(merchandiser => filters.merchandiser === 'all' || merchandiser.id === filters.merchandiser)
                      .map((merchandiser, index) => {
                        // Count filtered visits by this merchandiser
                        const merchandiserVisits = filteredVisits.filter(visit => visit.merchandiserid === merchandiser.id);
                        const visitsCount = merchandiserVisits.length;
                        
                        // Count filtered orders by this merchandiser
                        let ordersCount = filteredOrders.filter(order => 
                          order.visit_id && merchandiserVisits.some(visit => visit.id === order.visit_id)
                        ).length;
                        
                        // Calculate revenue from filtered orders
                        let revenue = 0;
                        
                        // Add revenue from filtered orders
                        filteredOrders.filter(order => 
                          order.visit_id && merchandiserVisits.some(visit => visit.id === order.visit_id)
                        ).forEach(order => {
                          revenue += (order.totalamount || 0);
                        });
                        
                        // Calculate performance percentage based on visits and orders
                        const totalPossibleScore = merchandiserVisits.length * 2; // Each visit could have an order
                        const actualScore = visitsCount + ordersCount;
                        
                        // If there are no visits and no orders, performance should be 0%, not 50%
                        const performancePercentage = totalPossibleScore > 0 
                          ? Math.min(100, Math.round((actualScore / totalPossibleScore) * 100))
                          : (visitsCount === 0 && ordersCount === 0) ? 0 : 50; // 0% if no data, 50% if some other scenario
                        
                        console.log(`Merchandiser ${merchandiser.fullname}: visits=${visitsCount}, orders=${ordersCount}, totalPossible=${totalPossibleScore}, actual=${actualScore}, performance=${performancePercentage}%`);
                        
                        return (
                    <div key={merchandiser.id} className="border rounded-md p-3">
                            <div className="flex items-center justify-between">
                      <div className="flex items-center">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium mr-3">
                          {merchandiser.fullname?.charAt(0) || merchandiser.email?.charAt(0) || '?'}
                        </div>
                        <div>
                          <div className="font-semibold">{merchandiser.fullname || merchandiser.email}</div>
                          <div className="text-xs text-muted-foreground">{merchandiser.email}</div>
                          {merchandiser.region && (
                            <div className="text-xs text-muted-foreground mt-1">Region: {merchandiser.region}</div>
                          )}
                        </div>
                      </div>
                              <div className="text-right">
                                <div className="font-semibold">₹{revenue.toLocaleString()}</div>
                                <div className="text-xs text-muted-foreground">{ordersCount} orders</div>
                    </div>
                </div>
                            <div className="mt-3">
                              <div className="flex justify-between text-xs mb-1">
                                <span>Performance</span>
                                <span>{performancePercentage}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-primary h-2 rounded-full" 
                                  style={{ width: `${performancePercentage}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    }
                  </>
              ) : (
                <div className="text-center text-muted-foreground py-6">No merchandisers found</div>
              )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="stores" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Store Distribution by Region</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={(() => {
                        // Filter stores based on current filters
                        const filteredStores = activeStores.filter(store => {
                          if (filters.location !== 'all') {
                            const storeCity = (store.city || '').trim().toLowerCase();
                            const filterCity = filters.location.trim().toLowerCase();
                            if (storeCity !== filterCity) return false;
                          }
                          
                          if (filters.beat !== 'all') {
                            const storeRegion = (store.beat || '').trim().toLowerCase();
                            const filterRegion = filters.beat.trim().toLowerCase();
                            if (storeRegion !== filterRegion) return false;
                          }
                          
                          return true;
                        });
                        
                        // Group stores by region/state with normalization
                        const storesByRegion = filteredStores.reduce((acc: Record<string, number>, store) => {
                          // Normalize state name: trim spaces, convert to lowercase, remove extra spaces
                          const rawRegion = store.state || 'Unknown';
                          const normalizedRegion = rawRegion
                            .trim()
                            .toLowerCase()
                            .replace(/\s+/g, ' '); // Replace multiple spaces with single space
                          
                          // Use a display name mapping for consistent display
                          const displayName = normalizeStateName(normalizedRegion);
                          
                          acc[displayName] = (acc[displayName] || 0) + 1;
                          return acc;
                        }, {});
                        
                        // Convert to array format for the chart
                        return Object.entries(storesByRegion).map(([name, value]) => ({
                          name,
                          value
                        }));
                      })()}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => {
                        const percentValue = percent || 0;
                        return `${name} ${(percentValue * 100).toFixed(0)}%`;
                      }}
                    >
                      {[
                        '#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088fe',
                        '#00C49F', '#FFBB28', '#FF8042', '#a4de6c', '#d0ed57'
                      ].map((color, index) => (
                        <Cell key={`cell-${index}`} fill={color} />
                      ))}
                    </Pie>
                    <Legend layout="vertical" verticalAlign="middle" align="right" />
                    <Tooltip 
                      formatter={(value) => [`${value} stores`, 'Count']}
                      labelStyle={{ fontWeight: 'bold' }}
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        borderRadius: '0.375rem',
                        border: '1px solid #E5E7EB',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Stores</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-4">
                  {(() => {
                    // Calculate store performance based ONLY on filtered visits with questionnaire data
                    const storePerformance = activeStores
                      .filter(store => {
                        if (filters.location !== 'all') {
                          const storeCity = (store.city || '').trim().toLowerCase();
                          const filterCity = filters.location.trim().toLowerCase();
                          if (storeCity !== filterCity) return false;
                        }
                        
                        if (filters.beat !== 'all') {
                          const storeRegion = (store.beat || '').trim().toLowerCase();
                          const filterRegion = filters.beat.trim().toLowerCase();
                          if (storeRegion !== filterRegion) return false;
                        }
                        
                        return true;
                      })
                      .map(store => {
                        // Debug logging
                        console.log(`Calculating performance for store: ${store.name} (${store.id})`);
                        
                        // Get all visits to this store for questionnaire order data
                        const storeVisits = filteredVisits.filter(visit => visit.storeid === store.id);
                        console.log(`- Found ${storeVisits.length} visits for this store`);
                        
                        // Calculate revenue
                        let revenue = 0;
                        let ordersCount = 0;
                        
                        // ONLY add revenue from visit questionnaire_data
                        storeVisits.forEach(visit => {
                          if (visit.questionnaire_data) {
                            try {
                              // Parse questionnaire data if it's a string
                              const questionnaire = typeof visit.questionnaire_data === 'string'
                                ? JSON.parse(visit.questionnaire_data)
                                : visit.questionnaire_data;
                              
                              // If there's an order with items, add to revenue
                              if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                                ordersCount += 1; // Count this as an order
                                
                                // Calculate revenue from items
                                const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
                                  const salePrice = Number(item.sale_price) || 0;
                                  const quantity = Number(item.quantity) || 0;
                                  const itemTotal = salePrice * quantity;
                                  console.log(`  - Visit order item: ${item.name}, ${quantity} x ₹${salePrice} = ₹${itemTotal}`);
                                  return sum + itemTotal;
                                }, 0);
                                
                                console.log(`  - Visit ${visit.id} order: ₹${orderRevenue}`);
                                revenue += orderRevenue;
                              }
                            } catch (e) {
                              console.error(`Error processing visit questionnaire data for visit ${visit.id}:`, e);
                            }
                          }
                        });
                        
                        console.log(`- Final revenue for ${store.name}: ₹${revenue}`);
                        console.log(`- Final order count for ${store.name}: ${ordersCount}`);
                        
                        return {
                          id: store.id,
                          name: store.name,
                          location: `${store.city || ''}, ${store.state || ''}`,
                          revenue,
                          ordersCount,
                          // Performance is now based ONLY on revenue
                          performancePercentage: 6 // Fixed percentage for UI display
                        };
                      });
                    
                    // Sort by revenue and take top 5
                    return storePerformance
                      .sort((a, b) => b.revenue - a.revenue)
                      .slice(0, 5)
                      .map((store, index) => (
                        <div key={store.id} className="border rounded-md p-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-semibold">{store.name}</div>
                              <div className="text-xs text-muted-foreground">{store.location}</div>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold">₹{Math.round(store.revenue).toLocaleString()}</div>
                              <div className="text-xs text-muted-foreground">{store.ordersCount} orders</div>
                            </div>
                          </div>
                          <div className="mt-3">
                            <div className="flex justify-between text-xs mb-1">
                              <span>Performance</span>
                              <span>{store.performancePercentage}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-primary h-2 rounded-full" 
                                style={{ width: `${store.performancePercentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ));
                  })()}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="visits" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Visit Completion Rate</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="flex flex-col items-center">
                  <div className="w-48 h-48 relative mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={(() => {
                            // Count visits by status
                            const visitCounts = {
                              completed: filteredVisits.filter(visit => visit.status === 'completed').length,
                              pending: filteredVisits.filter(visit => visit.status === 'pending').length,
                              cancelled: filteredVisits.filter(visit => visit.status === 'cancelled').length,
                            };
                            
                            // Ensure we have at least some data for visualization
                            if (visitCounts.completed === 0 && visitCounts.pending === 0 && visitCounts.cancelled === 0) {
                              return [
                                { name: 'No Data', value: 1 }
                              ];
                            }
                            
                            return [
                              { name: 'Completed', value: visitCounts.completed },
                              { name: 'Pending', value: visitCounts.pending },
                              { name: 'Cancelled', value: visitCounts.cancelled },
                            ];
                          })()}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={60}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="#f59e0b" />
                          <Cell fill="#ef4444" />
                        </Pie>
                        <Tooltip 
                          formatter={(value) => [`${value} visits`, 'Count']}
                          labelStyle={{ fontWeight: 'bold' }}
                          contentStyle={{ 
                            backgroundColor: 'white', 
                            borderRadius: '0.375rem',
                            border: '1px solid #E5E7EB',
                            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 w-full">
                    {(() => {
                      // Calculate percentages
                      const totalVisits = filteredVisits.length;
                      const completed = filteredVisits.filter(visit => visit.status === 'completed').length;
                      const pending = filteredVisits.filter(visit => visit.status === 'pending').length;
                      const cancelled = filteredVisits.filter(visit => visit.status === 'cancelled').length;
                      
                      const completedPercent = totalVisits > 0 ? Math.round((completed / totalVisits) * 100) : 0;
                      const pendingPercent = totalVisits > 0 ? Math.round((pending / totalVisits) * 100) : 0;
                      const cancelledPercent = totalVisits > 0 ? Math.round((cancelled / totalVisits) * 100) : 0;
                      
                      return (
                        <>
                          <div className="flex flex-col items-center">
                            <div className="text-sm font-medium text-gray-500">Completed</div>
                            <div className="text-2xl font-bold text-green-600">{completedPercent}%</div>
                          </div>
                          <div className="flex flex-col items-center">
                            <div className="text-sm font-medium text-gray-500">Pending</div>
                            <div className="text-2xl font-bold text-amber-500">{pendingPercent}%</div>
                          </div>
                          <div className="flex flex-col items-center">
                            <div className="text-sm font-medium text-gray-500">Cancelled</div>
                            <div className="text-2xl font-bold text-red-500">{cancelledPercent}%</div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Visit Duration Analysis</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsBarChart
                    data={(() => {
                      // Calculate visit durations where possible
                      const durations = recentVisits
                        .filter(visit => visit.checkintime && visit.checkouttime)
                        .map(visit => {
                          const checkin = new Date(visit.checkintime!);
                          const checkout = new Date(visit.checkouttime!);
                          // Duration in minutes
                          return Math.round((checkout.getTime() - checkin.getTime()) / (1000 * 60));
                        });
                      
                      // Group durations into categories
                      const durationGroups = {
                        'Less than 15 min': 0,
                        '15-30 min': 0,
                        '30-45 min': 0,
                        '45-60 min': 0,
                        'Over 60 min': 0
                      };
                      
                      durations.forEach(duration => {
                        if (duration < 15) durationGroups['Less than 15 min']++;
                        else if (duration < 30) durationGroups['15-30 min']++;
                        else if (duration < 45) durationGroups['30-45 min']++;
                        else if (duration < 60) durationGroups['45-60 min']++;
                        else durationGroups['Over 60 min']++;
                      });
                      
                      // Convert to array format for the chart
                      return Object.entries(durationGroups).map(([name, count]) => ({
                        name,
                        count
                      }));
                    })()}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7EB' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7EB' }}
                      label={{ value: 'Number of Visits', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip 
                      formatter={(value) => [`${value} visits`, 'Count']}
                      labelStyle={{ fontWeight: 'bold' }}
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        borderRadius: '0.375rem',
                        border: '1px solid #E5E7EB',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar dataKey="count" fill="#8884d8" radius={[4, 4, 0, 0]} />
                  </RechartsBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Recent Visit Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-3 px-4 text-left font-medium">Store</th>
                      <th className="py-3 px-4 text-left font-medium">Merchandiser</th>
                      <th className="py-3 px-4 text-left font-medium">Date</th>
                      <th className="py-3 px-4 text-left font-medium">Duration</th>
                      <th className="py-3 px-4 text-left font-medium">Status</th>
                      <th className="py-3 px-4 text-left font-medium">Orders</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVisits.slice(0, 5).map((visit) => {
                      // Find store name
                      const store = activeStores.find(s => s.id === visit.storeid);
                      const storeName = store?.name || 'Unknown Store';
                      
                      // Find merchandiser name
                      const merchandiser = merchandisers.find(m => m.id === visit.merchandiserid);
                      const merchandiserName = merchandiser?.fullname || 'Unknown';
                      
                      // Calculate duration if available
                      let duration = 'N/A';
                      if (visit.checkintime && visit.checkouttime) {
                        const checkin = new Date(visit.checkintime);
                        const checkout = new Date(visit.checkouttime);
                        const durationMinutes = Math.round((checkout.getTime() - checkin.getTime()) / (1000 * 60));
                        duration = `${durationMinutes} mins`;
                      }
                      
                      // Check if there's an order in the questionnaire data
                      let orderValue = '-';
                      if (visit.questionnaire_data) {
                        try {
                          const questionnaire = typeof visit.questionnaire_data === 'string'
                            ? JSON.parse(visit.questionnaire_data)
                            : visit.questionnaire_data;
                          
                          if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                            const orderRevenue = questionnaire.order.items.reduce((sum: number, item: any) => {
                              const salePrice = Number(item.sale_price) || 0;
                              const quantity = Number(item.quantity) || 0;
                              return sum + (salePrice * quantity);
                            }, 0);
                            
                            orderValue = `₹${orderRevenue.toLocaleString()}`;
                          }
                        } catch (e) {
                          console.error("Error processing visit questionnaire data:", e);
                        }
                      }
                      
                      return (
                        <tr key={visit.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4">{storeName}</td>
                          <td className="py-3 px-4">{merchandiserName}</td>
                          <td className="py-3 px-4">{new Date(visit.visitdate || visit.createdat).toLocaleDateString()}</td>
                          <td className="py-3 px-4">{duration}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              visit.status === 'completed' 
                                ? 'bg-green-100 text-green-800' 
                                : visit.status === 'pending' 
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {visit.status || 'pending'}
                            </span>
                          </td>
                          <td className="py-3 px-4">{orderValue}</td>
                        </tr>
                      );
                    })}
                    
                    {filteredVisits.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-muted-foreground">
                          No visits found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="products" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Best Selling Products</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {isLoading ? (
                <div className="flex justify-center items-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsBarChart
                      data={(() => {
                        // Extract products from orders in questionnaire data
                        const productSales: Record<string, { name: string, quantity: number, revenue: number }> = {};
                        
                        // Process orders from visits' questionnaire_data
                        filteredVisits.forEach(visit => {
                          if (visit.questionnaire_data) {
                            try {
                              // Parse questionnaire data if it's a string
                              const questionnaire = typeof visit.questionnaire_data === 'string'
                                ? JSON.parse(visit.questionnaire_data)
                                : visit.questionnaire_data;
                              
                              // If there's an order with items, process each product
                              if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                                questionnaire.order.items.forEach((item: any) => {
                                  const productId = item.product_id || item.id || '';
                                  const productName = item.name || 'Unknown Product';
                                  const quantity = Number(item.quantity) || 0;
                                  const salePrice = Number(item.sale_price) || 0;
                                  const revenue = quantity * salePrice;
                                  
                                  // Create or update product in our tracking object
                                  if (!productSales[productId]) {
                                    productSales[productId] = {
                                      name: productName,
                                      quantity: 0,
                                      revenue: 0
                                    };
                                  }
                                  
                                  productSales[productId].quantity += quantity;
                                  productSales[productId].revenue += revenue;
                                });
                              }
                            } catch (e) {
                              console.error("Error processing visit questionnaire data:", e);
                            }
                          }
                        });
                        
                        // Convert to array and sort by revenue
                        return Object.values(productSales)
                          .sort((a, b) => b.revenue - a.revenue)
                          .slice(0, 10) // Take top 10
                          .map(product => ({
                            name: product.name.length > 15 ? product.name.substring(0, 15) + '...' : product.name,
                            quantity: product.quantity,
                            revenue: product.revenue
                          }));
                      })()}
                      margin={{ top: 20, right: 30, left: 40, bottom: 60 }}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                      <XAxis type="number" />
                      <YAxis 
                        dataKey="name" 
                        type="category" 
                        tick={{ fontSize: 12 }}
                        width={120}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'revenue') return [`₹${value}`, 'Revenue'];
                          return [value, 'Quantity Sold'];
                        }}
                        labelStyle={{ fontWeight: 'bold' }}
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          borderRadius: '0.375rem',
                          border: '1px solid #E5E7EB',
                          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                        }}
                      />
                      <Legend />
                      <Bar dataKey="quantity" name="Quantity Sold" fill="#8884d8" />
                      <Bar dataKey="revenue" name="Revenue (₹)" fill="#82ca9d" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                  
                  <div className="mt-6">
                    <h3 className="text-lg font-medium mb-4">Top Products by Revenue</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="py-3 px-4 text-left font-medium">Product Name</th>
                            <th className="py-3 px-4 text-right font-medium">Quantity Sold</th>
                            <th className="py-3 px-4 text-right font-medium">Revenue</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            // Extract products from orders in questionnaire data
                            const productSales: Record<string, { name: string, quantity: number, revenue: number }> = {};
                            
                            // Process orders from visits' questionnaire_data
                            filteredVisits.forEach(visit => {
                              if (visit.questionnaire_data) {
                                try {
                                  // Parse questionnaire data if it's a string
                                  const questionnaire = typeof visit.questionnaire_data === 'string'
                                    ? JSON.parse(visit.questionnaire_data)
                                    : visit.questionnaire_data;
                                  
                                  // If there's an order with items, process each product
                                  if (questionnaire.order && questionnaire.order.items && questionnaire.order.items.length > 0) {
                                    questionnaire.order.items.forEach((item: any) => {
                                      const productId = item.product_id || item.id || '';
                                      const productName = item.name || 'Unknown Product';
                                      const quantity = Number(item.quantity) || 0;
                                      const salePrice = Number(item.sale_price) || 0;
                                      const revenue = quantity * salePrice;
                                      
                                      // Create or update product in our tracking object
                                      if (!productSales[productId]) {
                                        productSales[productId] = {
                                          name: productName,
                                          quantity: 0,
                                          revenue: 0
                                        };
                                      }
                                      
                                      productSales[productId].quantity += quantity;
                                      productSales[productId].revenue += revenue;
                                    });
                                  }
                                } catch (e) {
                                  console.error("Error processing visit questionnaire data:", e);
                                }
                              }
                            });
                            
                            // Convert to array and sort by revenue
                            const sortedProducts = Object.values(productSales)
                              .sort((a, b) => b.revenue - a.revenue)
                              .slice(0, 10); // Take top 10
                            //he
                            return sortedProducts.length > 0 ? (
                              sortedProducts.map((product, index) => (
                                <tr key={index} className="border-b hover:bg-gray-50">
                                  <td className="py-3 px-4">{product.name}</td>
                                  <td className="py-3 px-4 text-right">{product.quantity}</td>
                                  <td className="py-3 px-4 text-right">₹{product.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={3} className="py-6 text-center text-muted-foreground">
                                  No product sales data available
                                </td>
                              </tr>
                            );
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function normalizeStateName(stateName: string): string {
  // Map of normalized state names to display names
  const stateNameMap: Record<string, string> = {
    'tamil nadu': 'Tamil Nadu',
    'tamilnadu': 'Tamil Nadu',
    'tamil': 'Tamil Nadu',
    'tn': 'Tamil Nadu',
    // Add more state name mappings as needed
    'karnataka': 'Karnataka',
    'kerala': 'Kerala',
    'andhra pradesh': 'Andhra Pradesh',
    'andhra': 'Andhra Pradesh',
    'telangana': 'Telangana',
    // Add other states as needed
  };
  
  // Return the mapped name or capitalize the first letter of each word
  return stateNameMap[stateName] || 
    stateName.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
} 