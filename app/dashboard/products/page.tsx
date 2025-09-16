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
import { MoreHorizontal, Plus, Search, Package, DollarSign, IndianRupee, ShoppingCart, RefreshCw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";

import MagicCard from "@/components/MagicCard";
interface Product {
  id: string;
  name: string;
  category?: string;
  mrp: number;
  sku?: string;
  hsn_code?: string;
  gst_percentage?: number;
  is_active?: boolean;
  image?: string;
  max_discount?: number;
  [key: string]: any;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeProducts, setActiveProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();
  const router = useRouter();
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  // Function to fetch data that can be called at any time
  const fetchData = async () => {
    setIsLoading(true);
    try {
      console.log("Fetching products data...");
      
      if (!user?.id) {
        console.error("No user ID available");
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
        const result = await supabase
          .from('products')
          .select('*')
          .eq('admin_id', user.id);
        productsData = result.data;
        productsError = result.error;
      } else if (userRole === 'manager') {
        // Manager sees products from orders by their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabase
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            // Get visits from these merchandisers
            const { data: visits } = await supabase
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
                const result = await supabase
                  .from('products')
                  .select('*')
                  .in('id', uniqueProductIds);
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
        // Other roles cannot access products
        productsData = [];
        productsError = null;
      }
      
      if (productsError) {
        console.error("Error fetching products:", productsError.message, productsError);
        setProducts([]);
      } else {
        console.log("Fetched products:", productsData);
  
        // Make sure products have consistent property names
        const normalizedProducts = (productsData || []).map(product => ({
          ...product,
          // Ensure max_discount and is_active have default values if missing
          max_discount: product.max_discount || 0,
          is_active: product.is_active === undefined ? true : product.is_active,
          // Ensure mrp is a number
          mrp: typeof product.mrp === 'number' ? product.mrp : parseFloat(product.mrp) || 0
        }));
  
        setProducts(normalizedProducts);
        
        // Filter active products
        const active = normalizedProducts.filter(p => p.is_active);
        setActiveProducts(active);
      }
    } catch (error) {
      console.error("Error fetching data:", error instanceof Error ? error.message : String(error), error);
      // Set empty arrays to prevent UI errors
      setProducts([]);
      setActiveProducts([]);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Fetch data when component mounts
  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);
  
  // Filter products by search query
  const filteredProducts = products.filter(product => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      product.name?.toLowerCase().includes(query) ||
      product.category?.toLowerCase().includes(query) ||
      product.sku?.toLowerCase().includes(query) ||
      product.hsn_code?.toLowerCase().includes(query)
    );
  });
  
  // Calculate total inventory and categories
  const totalValue = products.reduce((sum, product) => sum + product.mrp, 0);
  const categories = [...new Set(products.filter(p => p.category).map(p => p.category))];
  
  // Function to handle product activation/deactivation
  const toggleProductStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ 
          is_active: !currentStatus,
          updatedat: new Date().toISOString()
        })
        .eq('id', id)
        .eq('admin_id', user?.id);
      
      if (error) {
        console.error('Error toggling product status:', error);
        return false;
      }
      
      // Refresh data after toggling status
      fetchData();
      return true;
    } catch (error) {
      console.error('Error in toggleProductStatus:', error);
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Products Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchData}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          <Button asChild>
            <Link href="/dashboard/products/add">
              <Plus className="mr-2 h-4 w-4" /> Add New Product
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
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : categories.length}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <IndianRupee className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : `₹${totalValue.toFixed(2)}`}</div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search products..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="outline">Filter by Category</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>S.No</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>MRP</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>HSN Code</TableHead>
              <TableHead>GST %</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product, index) => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium text-center">{index + 1}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img 
                        src={product.image || "https://placehold.co/40x40"} 
                        alt={product.name} 
                        className="h-10 w-10 rounded-md object-cover"
                      />
                      <div className="font-medium">{product.name}</div>
                    </div>
                  </TableCell>
                  <TableCell>{product.category || 'Uncategorized'}</TableCell>
                  <TableCell>₹{product.mrp.toFixed(2)}</TableCell>
                  <TableCell><span className="text-xs text-muted-foreground">{product.sku || 'N/A'}</span></TableCell>
                  <TableCell>{product.hsn_code || 'N/A'}</TableCell>
                  <TableCell>{product.gst_percentage || 0}%</TableCell>
                  <TableCell>
                    <div className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      product.is_active
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {product.is_active ? 'Active' : 'Inactive'}
                    </div>
                  </TableCell>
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
                          <Link href={`/dashboard/products/view/${product.id}`}>
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/products/edit/${product.id}`}>
                            Edit Product
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => toggleProductStatus(product.id, product.is_active || false)}
                            className={
                            product.is_active 
                              ? 'text-destructive hover:bg-destructive/10' 
                              : 'text-green-600 hover:bg-green-50'
                            }
                          >
                            {product.is_active ? 'Deactivate Product' : 'Activate Product'}
                          </DropdownMenuItem>
                        <DropdownMenuItem asChild className="text-destructive font-bold">
                          <Link href={`/dashboard/products/delete/${product.id}`}>
                            Delete Product
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No products found. Click "Add New Product" to create your first product.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      )}
    </div>
  );
} 