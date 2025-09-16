"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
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
  Package,
  AlertTriangle,
  BarChart,
  RefreshCw,
  Plus,
  Gift,
  RotateCcw,
  ShoppingCart,
  AlertCircle,
  XCircle,
  Store
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";

import MagicCard from "@/components/MagicCard";
import PillNav from "@/components/PillNav";
interface Product {
  id: string;
  name: string;
  category?: string;
  mrp: number;
  price?: number;
  sku?: string;
  hsn_code?: string;
  gst_percentage?: number;
  is_active?: boolean;
  image?: string;
  [key: string]: any;
}

interface ProductInventory {
  id: string;
  product_id: string;
  total_quantity: number;
  batch_number?: string;
  expiry_date?: string;
  [key: string]: any;
}

interface ProductWithInventory extends Product {
  inventory?: ProductInventory;
  low_stock_threshold?: number;
}

interface SampleItem {
  id: string;
  name: string;
  description?: string;
  mrp?: number;
  sale_price?: number;
  is_active?: boolean;
  admin_id: string;
  createdat?: string;
  updatedat?: string;
}

interface SampleInventory {
  id: string;
  product_id: string;
  initial_quantity: number;
  remaining_quantity: number;
  batch_number?: string;
  expiry_date?: string;
  is_active?: boolean;
  admin_id: string;
  createdat?: string;
  updatedat?: string;
}

interface ReturnReason {
  id: string;
  reason: string;
  description?: string;
  is_active?: boolean;
  admin_id: string;
  createdat?: string;
  updatedat?: string;
}

interface ProductReturn {
  id: string;
  storeid: string;
  visit_id: string;
  product_id: string;
  quantity: number;
  reason_id?: string;
  status?: string;
  admin_id: string;
  createdat?: string;
  updatedat?: string;
  stores?: {
    id: string;
    name: string;
    address?: string;
  };
  product_name?: string;
  reason_text?: string;
}

interface StoreInventory {
  id: string;
  store_id: string;
  product_id: string;
  visit_id?: string;
  current_quantity: string;
  previous_quantity?: string;
  min_stock_level?: number;
  expiry_date?: string;
  shelf_space?: string;
  expiry_tracking?: boolean;
  shelf_allocation?: boolean;
  quantity: number;
  admin_id: string;
  createdat?: string;
  updatedat?: string;
  stores?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    state?: string;
  };
  products?: {
    id: string;
    name: string;
    category?: string;
    mrp?: number;
  };
}

export default function InventoryPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductWithInventory[]>([]);
  const [sampleItems, setSampleItems] = useState<SampleItem[]>([]);
  const [sampleInventory, setSampleInventory] = useState<SampleInventory[]>([]);
  const [returnReasons, setReturnReasons] = useState<ReturnReason[]>([]);
  const [productReturns, setProductReturns] = useState<ProductReturn[]>([]);
  const [storeInventory, setStoreInventory] = useState<StoreInventory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const { user } = useAuth();
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Function to fetch sample items
  const fetchSampleItems = async () => {
    try {
      if (!user?.id) return;
      
      const { data, error } = await supabaseClient
        .from('sample_items')
        .select('*')
        .eq('admin_id', user.id)
        .order('name', { ascending: true });
      
      if (error) {
        console.error('Error fetching sample items:', error);
        setSampleItems([]);
        return;
      }
      
      setSampleItems(data || []);
    } catch (error) {
      console.error('Error in fetchSampleItems:', error);
      setSampleItems([]);
    }
  };

  // Function to fetch sample inventory
  const fetchSampleInventory = async () => {
    try {
      if (!user?.id) return;
      
      const { data, error } = await supabaseClient
        .from('sample_inventory')
        .select('*')
        .eq('admin_id', user.id)
        .order('createdat', { ascending: false });
      
      if (error) {
        console.error('Error fetching sample inventory:', error);
        setSampleInventory([]);
        return;
      }
      
      setSampleInventory(data || []);
    } catch (error) {
      console.error('Error in fetchSampleInventory:', error);
      setSampleInventory([]);
    }
  };

  // Function to fetch return reasons
  const fetchReturnReasons = async () => {
    try {
      if (!user?.id) return;
      
      // First try to get admin_id from profiles table
      let adminId = user.id;
      try {
        const profileResponse = await fetch(`/api/profiles/${user.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          adminId = profileData.admin_id || user.id;
        }
      } catch (error) {
        console.error("Error getting admin_id:", error);
      }
      
      const { data, error } = await supabaseClient
        .from('return_reasons')
        .select('*')
        .eq('admin_id', adminId)
        .order('reason', { ascending: true });
      
      if (error) {
        console.error('Error fetching return reasons:', error);
        setReturnReasons([]);
        return;
      }
      
      setReturnReasons(data || []);
    } catch (error) {
      console.error('Error in fetchReturnReasons:', error);
      setReturnReasons([]);
    }
  };

  // Function to fetch product returns from visits data
  const fetchProductReturns = async () => {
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
      
      let visitsData: any[] = [];
      let visitsError = null;
      
      if (userRole === 'admin') {
        // Admin sees all visits under their admin_id
        const result = await supabaseClient
          .from('visits')
          .select(`
            id,
            storeid,
            merchandiserid,
            visitdate,
            questionnaire_data,
            stores:storeid (
              id,
              name,
              address
            )
          `)
          .eq('admin_id', user.id)
          .order('visitdate', { ascending: false });
        visitsData = result.data || [];
        visitsError = result.error;
      } else if (userRole === 'manager') {
        // Manager sees visits from their assigned merchandisers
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
                id,
                storeid,
                merchandiserid,
                visitdate,
                questionnaire_data,
                stores:storeid (
                  id,
                  name,
                  address
                )
              `)
              .in('merchandiserid', merchandiserIds)
              .order('visitdate', { ascending: false });
            visitsData = result.data || [];
            visitsError = result.error;
          } else {
            visitsData = [];
            visitsError = null;
          }
        } else {
          visitsData = [];
          visitsError = null;
        }
      } else {
        visitsData = [];
        visitsError = null;
      }
      
      if (visitsError) {
        console.error('Error fetching visits for returns:', visitsError);
        setProductReturns([]);
        return;
      }
      
      // Extract returns data from questionnaire_data
      const returnsData: ProductReturn[] = [];
      
      if (visitsData && visitsData.length > 0) {
        // Get all unique product IDs from returns
        const productIds = new Set();
        const reasonIds = new Set();
        
        visitsData.forEach(visit => {
          if (visit.questionnaire_data) {
            try {
              const questionnaire = typeof visit.questionnaire_data === 'string'
                ? JSON.parse(visit.questionnaire_data)
                : visit.questionnaire_data;
              
              if (questionnaire.returns && questionnaire.returns.items && questionnaire.returns.items.length > 0) {
                questionnaire.returns.items.forEach((returnItem: any) => {
                  if (returnItem.id) productIds.add(returnItem.id);
                  if (returnItem.reason) reasonIds.add(returnItem.reason);
                });
              }
            } catch (e) {
              console.error("Error parsing questionnaire data for returns:", e);
            }
          }
        });
        
        // Fetch product names
        let productsData: any[] = [];
        if (productIds.size > 0) {
          const { data: products } = await supabaseClient
            .from('products')
            .select('id, name')
            .in('id', Array.from(productIds));
          productsData = products || [];
        }
        
        // Fetch return reasons
        let reasonsData: any[] = [];
        if (reasonIds.size > 0) {
          const { data: reasons } = await supabaseClient
            .from('return_reasons')
            .select('id, reason')
            .in('id', Array.from(reasonIds));
          reasonsData = reasons || [];
        }
        
        // Process returns with product names and reason text
        visitsData.forEach(visit => {
          if (visit.questionnaire_data) {
            try {
              const questionnaire = typeof visit.questionnaire_data === 'string'
                ? JSON.parse(visit.questionnaire_data)
                : visit.questionnaire_data;
              
              if (questionnaire.returns && questionnaire.returns.items && questionnaire.returns.items.length > 0) {
                questionnaire.returns.items.forEach((returnItem: any) => {
                  const product = productsData.find(p => p.id === returnItem.id);
                  const reason = reasonsData.find(r => r.id === returnItem.reason);
                  
                  returnsData.push({
                    id: `${visit.id}-${returnItem.id}`,
                    storeid: visit.storeid,
                    visit_id: visit.id,
                    product_id: returnItem.id,
                    quantity: returnItem.quantity || 0,
                    reason_id: returnItem.reason || null,
                    status: 'pending',
                    admin_id: user.id,
                    createdat: visit.visitdate,
                    updatedat: visit.visitdate,
                    stores: visit.stores,
                    product_name: product?.name || `Product ${returnItem.id.slice(0, 8)}`,
                    reason_text: reason?.reason || returnItem.reason || 'No reason provided'
                  });
                });
              }
            } catch (e) {
              console.error("Error parsing questionnaire data for returns:", e);
            }
          }
        });
      }
      
      setProductReturns(returnsData);
    } catch (error) {
      console.error('Error in fetchProductReturns:', error);
      setProductReturns([]);
    }
  };

  // Function to fetch store inventory
  const fetchStoreInventory = async () => {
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
      
      let storeInventoryData: StoreInventory[] = [];
      
      if (userRole === 'admin') {
        // Admin sees all store inventory under their admin_id
        const { data, error } = await supabaseClient
          .from('store_inventory')
          .select('*')
          .eq('admin_id', user.id)
          .order('createdat', { ascending: false });
        
        if (error) {
          console.error('Error fetching store inventory:', error);
          setStoreInventory([]);
          return;
        }
        
        // Manually fetch related data
        if (data && data.length > 0) {
          const storeIds = [...new Set(data.map(item => item.store_id))];
          const productIds = [...new Set(data.map(item => item.product_id))];
          
          // Fetch stores data
          const { data: storesData } = await supabaseClient
            .from('stores')
            .select('id, name, address, city, state')
            .in('id', storeIds);
          
          // Fetch products data
          const { data: productsData } = await supabaseClient
            .from('products')
            .select('id, name, category, mrp')
            .in('id', productIds);
          
          // Map the data
          storeInventoryData = data.map(item => ({
            ...item,
            stores: storesData?.find(s => s.id === item.store_id),
            products: productsData?.find(p => p.id === item.product_id)
          }));
        }
      } else if (userRole === 'manager' && userProfileId) {
        // Manager sees store inventory for their managed merchandisers
        const { data: managedMerchandisers } = await supabaseClient
          .from('manager_managed_merchandisers')
          .select('merchandiser_id')
          .eq('manager_id', userProfileId);
        
        if (managedMerchandisers && managedMerchandisers.length > 0) {
          const merchandiserIds = managedMerchandisers.map(m => m.merchandiser_id);
          
          // Get visits for managed merchandisers
          const { data: visitsData } = await supabaseClient
            .from('visits')
            .select('id, storeid, merchandiserid')
            .in('merchandiserid', merchandiserIds);
          
          if (visitsData && visitsData.length > 0) {
            const visitIds = visitsData.map(v => v.id);
            
            const { data, error } = await supabaseClient
              .from('store_inventory')
              .select('*')
              .in('visit_id', visitIds)
              .order('createdat', { ascending: false });
            
            if (error) {
              console.error('Error fetching store inventory for manager:', error);
            } else if (data && data.length > 0) {
              // Manually fetch related data
              const storeIds = [...new Set(data.map(item => item.store_id))];
              const productIds = [...new Set(data.map(item => item.product_id))];
              
              const [storesResult, productsResult] = await Promise.all([
                supabaseClient
                  .from('stores')
                  .select('id, name, address, city, state')
                  .in('id', storeIds),
                supabaseClient
                  .from('products')
                  .select('id, name, category, mrp')
                  .in('id', productIds)
              ]);
              
              storeInventoryData = data.map(item => ({
                ...item,
                stores: storesResult.data?.find(s => s.id === item.store_id),
                products: productsResult.data?.find(p => p.id === item.product_id)
              }));
            }
          }
        }
      } else if (userRole === 'merchandiser' && userProfileId) {
        // Merchandiser sees only their own store inventory
        const { data: visitsData } = await supabaseClient
          .from('visits')
          .select('id, storeid, merchandiserid')
          .eq('merchandiserid', userProfileId);
        
        if (visitsData && visitsData.length > 0) {
          const visitIds = visitsData.map(v => v.id);
          
          const { data, error } = await supabaseClient
            .from('store_inventory')
            .select('*')
            .in('visit_id', visitIds)
            .order('createdat', { ascending: false });
          
          if (error) {
            console.error('Error fetching store inventory for merchandiser:', error);
          } else if (data && data.length > 0) {
            // Manually fetch related data
            const storeIds = [...new Set(data.map(item => item.store_id))];
            const productIds = [...new Set(data.map(item => item.product_id))];
            
            const [storesResult, productsResult] = await Promise.all([
              supabaseClient
                .from('stores')
                .select('id, name, address, city, state')
                .in('id', storeIds),
              supabaseClient
                .from('products')
                .select('id, name, category, mrp')
                .in('id', productIds)
            ]);
            
            storeInventoryData = data.map(item => ({
              ...item,
              stores: storesResult.data?.find(s => s.id === item.store_id),
              products: productsResult.data?.find(p => p.id === item.product_id)
            }));
          }
        }
      }
      
      console.log('Store inventory data:', storeInventoryData);
      setStoreInventory(storeInventoryData);
    } catch (error) {
      console.error('Error in fetchStoreInventory:', error);
      setStoreInventory([]);
    }
  };

  // Function to fetch inventory data that can be called at any time
  const fetchInventory = async () => {
    setIsLoading(true);
    try {
      console.log("Fetching inventory data...");
      
      if (!user?.id) {
        console.error("No user ID available");
        setProducts([]);
        setIsLoading(false);
        return;
      }
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin'; // Default to admin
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
      
      // Fetch products based on user role
      let productsData = null;
      let productsError = null;
      
      if (userRole === 'admin') {
        // Admin sees all products under their admin_id
        const result = await supabaseClient
          .from('products')
          .select('*')
          .eq('admin_id', user.id)
          .order('name', { ascending: true });
        productsData = result.data;
        productsError = result.error;
      } else if (userRole === 'manager') {
        // Manager sees products from orders by their assigned merchandisers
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
              .select('questionnaire_data')
              .in('merchandiserid', merchandiserIds);
            
            if (visits && visits.length > 0) {
              // Extract product IDs from questionnaire data
              const productIds = new Set();
              visits.forEach(visit => {
                if (visit.questionnaire_data) {
                  try {
                    const questionnaire = typeof visit.questionnaire_data === 'string'
                      ? JSON.parse(visit.questionnaire_data)
                      : visit.questionnaire_data;
                    
                    if (questionnaire.order && questionnaire.order.items) {
                      questionnaire.order.items.forEach((item: any) => {
                        if (item.product_id) {
                          productIds.add(item.product_id);
                        }
                      });
                    }
                  } catch (e) {
                    console.error("Error parsing questionnaire data:", e);
                  }
                }
              });
              
              if (productIds.size > 0) {
                const uniqueProductIds = Array.from(productIds);
                
                // Fetch product details for these product IDs
                const result = await supabaseClient
                  .from('products')
                  .select('*')
                  .in('id', uniqueProductIds)
                  .order('name', { ascending: true });
                productsData = result.data;
                productsError = result.error;
              } else {
                productsData = [];
                productsError = null;
              }
            } else {
              productsData = [];
              productsError = null;
            }
          } else {
            productsData = [];
            productsError = null;
          }
        } else {
          productsData = [];
          productsError = null;
        }
      } else {
        // Other roles cannot access inventory
        productsData = [];
        productsError = null;
      }
      
      if (productsError) {
        console.error('Error fetching products:', productsError);
        setProducts([]);
        return;
      }
      
      // Fetch inventory data based on user role
      let inventoryData = null;
      let inventoryError = null;
      
      if (userRole === 'admin') {
        // Admin sees all inventory under their admin_id
        const result = await supabaseClient
          .from('product_inventory')
          .select('*')
          .eq('admin_id', user.id);
        inventoryData = result.data;
        inventoryError = result.error;
      } else if (userRole === 'manager') {
        // Manager sees inventory for products they can access
        if (productsData && productsData.length > 0) {
          const productIds = productsData.map(p => p.id);
          
          const result = await supabaseClient
            .from('product_inventory')
            .select('*')
            .in('product_id', productIds);
          inventoryData = result.data;
          inventoryError = result.error;
        } else {
          inventoryData = [];
          inventoryError = null;
        }
      }

      if (inventoryError) {
        console.error('Error fetching inventory:', inventoryError);
        setProducts([]);
        return;
      }

      // Map inventory data to products
      const productsWithInventory = productsData?.map(product => {
        const inventory = inventoryData?.find(inv => inv.product_id === product.id);
        return {
          ...product,
          inventory: inventory || null,
          low_stock_threshold: product.low_stock_threshold || 10,
          mrp: typeof product.mrp === 'number' ? product.mrp : parseFloat(product.mrp) || 0,
          price: typeof product.price === 'number' ? product.price : parseFloat(product.price) || 0
        };
      }) || [];
      
      console.log('Products with inventory:', productsWithInventory);
      setProducts(productsWithInventory);
      
      // Fetch additional data for sample and returns management
      // Use Promise.allSettled to prevent one failure from stopping others
      await Promise.allSettled([
        fetchSampleItems(),
        fetchSampleInventory(),
        fetchReturnReasons(),
        fetchProductReturns(),
        fetchStoreInventory()
      ]);
    } catch (error) {
      console.error('Error:', error);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch inventory when component mounts
  useEffect(() => {
    if (user) {
      fetchInventory();
    }
  }, [user]);
  
  // Filter products by search query
  const filteredBySearch = products.filter(product => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      product.name?.toLowerCase().includes(query) ||
      product.category?.toLowerCase().includes(query) ||
      product.sku?.toLowerCase().includes(query)
    );
  });
  
  // Filter products by tab
  const displayedProducts = filteredBySearch.filter(product => {
    const stockQuantity = product.inventory?.total_quantity || 0;
    
    if (activeTab === "all") return true;
    if (activeTab === "low_stock") return stockQuantity > 0 && stockQuantity < (product.low_stock_threshold || 10);
    if (activeTab === "out_of_stock") return stockQuantity <= 0;
    return true;
  });
  
  // Count products by stock status
  const lowStockProducts = products.filter(product => {
    const stockQuantity = product.inventory?.total_quantity || 0;
    return stockQuantity > 0 && stockQuantity < (product.low_stock_threshold || 10);
  }).length;
  
  const outOfStockProducts = products.filter(product => {
    const stockQuantity = product.inventory?.total_quantity || 0;
    return stockQuantity <= 0;
  }).length;
  
  // Calculate total inventory value
  const totalInventoryValue = products.reduce((sum, product) => {
    const totalQuantity = product.inventory?.total_quantity || 0;
    return sum + (product.mrp * totalQuantity || 0);
  }, 0);
  
  // Update stock quantity
  const updateStockQuantity = async (productId: string, newQuantity: number, currentQuantity: number) => {
    try {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }

      // Check if inventory record exists
      const { data: existingInventory, error: checkError } = await supabaseClient
        .from('product_inventory')
        .select('*')
        .eq('product_id', productId)
        .eq('admin_id', user.id)
        .maybeSingle();
      
      if (checkError) {
        console.error('Error checking inventory:', checkError);
        return;
      }
      
      const now = new Date().toISOString();
      
      // If inventory exists, update it
      if (existingInventory) {
        const { error: updateError } = await supabaseClient
          .from('product_inventory')
          .update({ 
            total_quantity: newQuantity,
            updatedat: now
          })
          .eq('id', existingInventory.id)
          .eq('admin_id', user.id);
        
        if (updateError) {
          console.error('Error updating inventory:', updateError);
          return;
        }
    } else {
        // If inventory doesn't exist, create it
        const { error: insertError } = await supabaseClient
          .from('product_inventory')
          .insert({ 
            product_id: productId,
            total_quantity: newQuantity,
            admin_id: user.id,
            createdat: now,
            updatedat: now
          });
        
        if (insertError) {
          console.error('Error creating inventory:', insertError);
          return;
        }
      }
      
      // Update local state
      setProducts(prevProducts => 
        prevProducts.map(product => {
          if (product.id === productId) {
            const updatedInventory = product.inventory ? {
              ...product.inventory,
              total_quantity: newQuantity
            } : {
              id: '',
              product_id: productId,
              total_quantity: newQuantity
            };
            
            return {
              ...product,
              inventory: updatedInventory
            };
          }
          return product;
        })
      );
    } catch (error) {
      console.error('Error in updateStockQuantity:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Inventory Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchInventory}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          <Button asChild>
            <Link href="/dashboard/inventory/add">
              <Plus className="mr-2 h-4 w-4" /> Add Stock
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : products.length}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : lowStockProducts}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
              <BarChart className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : `₹${totalInventoryValue.toFixed(2)}`}</div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>

      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <PillNav
            items={[
              {
                label: "All Products",
                href: "#all",
                ariaLabel: "View all products"
              },
              {
                label: `Low Stock${lowStockProducts > 0 ? ` (${lowStockProducts})` : ''}`,
                href: "#low_stock",
                ariaLabel: "View low stock products"
              },
              {
                label: `Out of Stock${outOfStockProducts > 0 ? ` (${outOfStockProducts})` : ''}`,
                href: "#out_of_stock",
                ariaLabel: "View out of stock products"
              },
              {
                label: "Sample Management",
                href: "#samples",
                ariaLabel: "Manage sample items"
              },
              {
                label: "Returns Management",
                href: "#returns",
                ariaLabel: "Manage product returns"
              },
              {
                label: "Store Inventory",
                href: "#store_inventory",
                ariaLabel: "View store inventory"
              }
            ]}
            activeHref={`#${activeTab}`}
            className="relative"
            onItemClick={(href) => {
              const tab = href.replace('#', '');
              setActiveTab(tab);
            }}
          />
          
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products..."
              className="pl-8 w-[200px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        
        <TabsContent value="all" className="mt-4">
          {renderInventoryTable(displayedProducts, isLoading, updateStockQuantity)}
        </TabsContent>
        <TabsContent value="low_stock" className="mt-4">
          {renderInventoryTable(displayedProducts, isLoading, updateStockQuantity)}
        </TabsContent>
        <TabsContent value="out_of_stock" className="mt-4">
          {renderInventoryTable(displayedProducts, isLoading, updateStockQuantity)}
        </TabsContent>
        <TabsContent value="samples" className="mt-4">
          {renderSampleManagement(sampleItems, sampleInventory, isLoading)}
        </TabsContent>
        <TabsContent value="returns" className="mt-4">
          {renderReturnsManagement(returnReasons, productReturns, isLoading)}
        </TabsContent>
        <TabsContent value="store_inventory" className="mt-4">
          {renderStoreInventory(storeInventory, isLoading)}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function renderInventoryTable(
  products: ProductWithInventory[], 
  isLoading: boolean, 
  updateStockQuantity: (productId: string, newQuantity: number, currentQuantity: number) => Promise<void>
) {
  const router = useRouter();

  if (isLoading) {
    return <div className="text-center py-4">Loading inventory data...</div>;
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500">
        No products found in inventory.
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>S.No</TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Batch Number</TableHead>
            <TableHead>Expiry Date</TableHead>
            <TableHead>Stock Quantity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product, index) => {
            const inventory = product.inventory;
            const stockQuantity = inventory?.total_quantity || 0;
            const isLowStock = stockQuantity > 0 && stockQuantity < (product.low_stock_threshold || 10);
            const isOutOfStock = stockQuantity <= 0;

            return (
              <TableRow key={product.id}>
                <TableCell className="font-medium text-center">{index + 1}</TableCell>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-8 h-8 rounded object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
                        <Package className="w-4 h-4 text-gray-400" />
                      </div>
                    )}
                    <span>{product.name}</span>
                  </div>
                </TableCell>
                <TableCell>{product.category || '-'}</TableCell>
                <TableCell>{product.sku || '-'}</TableCell>
                <TableCell>{inventory?.batch_number || '-'}</TableCell>
                <TableCell>
                  {inventory?.expiry_date 
                    ? new Date(inventory.expiry_date).toLocaleDateString()
                    : '-'}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">{stockQuantity}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {isOutOfStock ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      Out of Stock
                    </span>
                  ) : isLowStock ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      Low Stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      In Stock
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/inventory/track/${inventory?.id}`}>
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/inventory/edit/${inventory?.id}`}>
                          Edit Inventory
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

// Sample Management Component
function renderSampleManagement(sampleItems: SampleItem[], sampleInventory: SampleInventory[], isLoading: boolean) {
  const [activeSampleTab, setActiveSampleTab] = useState("items");
  const [showAddDialog, setShowAddDialog] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Sample Management</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Plus className="mr-2 h-4 w-4" /> Add Sample Item
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Package className="mr-2 h-4 w-4" /> Add to Inventory
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add to Inventory</DialogTitle>
                <DialogDescription>
                  Choose the type of inventory you want to add items to.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center justify-center gap-2"
                    onClick={() => {
                      setShowAddDialog(false);
                      // Navigate to regular inventory add page
                      window.location.href = '/dashboard/inventory/add';
                    }}
                  >
                    <Package className="h-6 w-6" />
                    <span className="text-sm font-medium">Regular Inventory</span>
                    <span className="text-xs text-muted-foreground">Add products to main inventory</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center justify-center gap-2"
                    onClick={() => {
                      setShowAddDialog(false);
                      // Navigate to sample inventory add page
                      // For now, we'll show an alert since we don't have a sample add page yet
                      alert('Sample inventory add functionality coming soon!');
                    }}
                  >
                    <Gift className="h-6 w-6" />
                    <span className="text-sm font-medium">Sample Inventory</span>
                    <span className="text-xs text-muted-foreground">Add samples to inventory</span>
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs value={activeSampleTab} onValueChange={setActiveSampleTab}>
        <TabsList>
          <TabsTrigger value="items">Sample Items</TabsTrigger>
          <TabsTrigger value="inventory">Sample Inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5" />
                Sample Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">Loading sample items...</div>
              ) : sampleItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Gift className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p>No sample items found.</p>
                  <p className="text-sm">Add sample items to start managing samples.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>MRP</TableHead>
                      <TableHead>Sale Price</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sampleItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.description || '-'}</TableCell>
                        <TableCell>₹{item.mrp || 0}</TableCell>
                        <TableCell>₹{item.sale_price || 0}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {item.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>Edit</DropdownMenuItem>
                              <DropdownMenuItem>View Details</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Sample Inventory
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">Loading sample inventory...</div>
              ) : sampleInventory.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p>No sample inventory found.</p>
                  <p className="text-sm">Add samples to inventory to start tracking.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sample Item</TableHead>
                      <TableHead>Initial Qty</TableHead>
                      <TableHead>Remaining Qty</TableHead>
                      <TableHead>Batch Number</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sampleInventory.map((inventory) => (
                      <TableRow key={inventory.id}>
                        <TableCell className="font-medium">
                          Sample Item #{inventory.product_id.slice(0, 8)}
                        </TableCell>
                        <TableCell>{inventory.initial_quantity}</TableCell>
                        <TableCell>{inventory.remaining_quantity}</TableCell>
                        <TableCell>{inventory.batch_number || '-'}</TableCell>
                        <TableCell>
                          {inventory.expiry_date 
                            ? new Date(inventory.expiry_date).toLocaleDateString()
                            : '-'
                          }
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            inventory.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {inventory.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>Edit</DropdownMenuItem>
                              <DropdownMenuItem>View Details</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Returns Management Component
function renderReturnsManagement(returnReasons: ReturnReason[], productReturns: ProductReturn[], isLoading: boolean) {
  const [showAddReturnsDialog, setShowAddReturnsDialog] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Returns Management</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Plus className="mr-2 h-4 w-4" /> Add Return Reason
          </Button>
          <Dialog open={showAddReturnsDialog} onOpenChange={setShowAddReturnsDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <RotateCcw className="mr-2 h-4 w-4" /> Process Return
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Process Return</DialogTitle>
                <DialogDescription>
                  Choose how you want to process the return.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center justify-center gap-2"
                    onClick={() => {
                      setShowAddReturnsDialog(false);
                      alert('Process new return functionality coming soon!');
                    }}
                  >
                    <RotateCcw className="h-6 w-6" />
                    <span className="text-sm font-medium">New Return</span>
                    <span className="text-xs text-muted-foreground">Process a new product return</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center justify-center gap-2"
                    onClick={() => {
                      setShowAddReturnsDialog(false);
                      alert('View returns history functionality coming soon!');
                    }}
                  >
                    <BarChart className="h-6 w-6" />
                    <span className="text-sm font-medium">View History</span>
                    <span className="text-xs text-muted-foreground">View all processed returns</span>
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5" />
                Product Returns
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">Loading product returns...</div>
              ) : productReturns.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <RotateCcw className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p>No product returns found.</p>
                  <p className="text-sm">Returns will appear here when processed.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Store</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productReturns.map((returnItem) => (
                      <TableRow key={returnItem.id}>
                        <TableCell className="font-medium">
                          {returnItem.product_name || `Product ${returnItem.product_id.slice(0, 8)}`}
                        </TableCell>
                        <TableCell>{returnItem.stores?.name || `Store ${returnItem.storeid.slice(0, 8)}`}</TableCell>
                        <TableCell>{returnItem.quantity}</TableCell>
                        <TableCell>{returnItem.reason_text || 'No reason provided'}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            returnItem.status === 'pending' 
                              ? 'bg-yellow-100 text-yellow-800'
                              : returnItem.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {returnItem.status || 'Pending'}
                          </span>
                        </TableCell>
                        <TableCell>
                          {returnItem.createdat 
                            ? new Date(returnItem.createdat).toLocaleDateString()
                            : '-'
                          }
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
      </div>
    </div>
  );
}

function renderStoreInventory(storeInventory: StoreInventory[], isLoading: boolean) {
  if (isLoading) {
    return <div className="text-center py-4">Loading store inventory data...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Store Inventory</h2>
        <div className="text-sm text-muted-foreground">
          {storeInventory.length} inventory records
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Store Inventory Records</CardTitle>
        </CardHeader>
        <CardContent>
          {storeInventory.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Store className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p>No store inventory records found.</p>
              <p className="text-sm">Inventory data will appear here when merchandisers visit stores.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Store</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Current Quantity</TableHead>
                  <TableHead>Previous Quantity</TableHead>
                  <TableHead>Min Stock Level</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Shelf Space</TableHead>
                  <TableHead>Created Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {storeInventory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {item.stores?.name || `Store ${item.store_id.slice(0, 8)}`}
                        </div>
                        {item.stores?.address && (
                          <div className="text-sm text-muted-foreground">
                            {item.stores.address}
                          </div>
                        )}
                        {item.stores?.city && item.stores?.state && (
                          <div className="text-xs text-muted-foreground">
                            {item.stores.city}, {item.stores.state}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {item.products?.name || `Product ${item.product_id.slice(0, 8)}`}
                        </div>
                        {item.products?.category && (
                          <div className="text-sm text-muted-foreground">
                            {item.products.category}
                          </div>
                        )}
                        {item.products?.mrp && (
                          <div className="text-xs text-muted-foreground">
                            MRP: ₹{item.products.mrp}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {item.current_quantity || item.quantity || 'N/A'}
                    </TableCell>
                    <TableCell>
                      {item.previous_quantity || 'N/A'}
                    </TableCell>
                    <TableCell>
                      {item.min_stock_level || 'N/A'}
                    </TableCell>
                    <TableCell>
                      {item.expiry_date || 'N/A'}
                    </TableCell>
                    <TableCell>
                      {item.shelf_space || 'N/A'}
                    </TableCell>
                    <TableCell>
                      {item.createdat ? new Date(item.createdat).toLocaleDateString() : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 