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
  Plus
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";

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

export default function InventoryPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductWithInventory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const { user } = useAuth();
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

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
      
      // Fetch products with admin_id filter - use products table to match what's used in products page
      const { data: productsData, error: productsError } = await supabaseClient
        .from('products')
        .select('*')
        .eq('admin_id', user.id)
        .order('name', { ascending: true });
      
      if (productsError) {
        console.error('Error fetching products:', productsError);
        setProducts([]);
        return;
      }
      
      // Fetch inventory data
      const { data: inventoryData, error: inventoryError } = await supabaseClient
        .from('product_inventory')
        .select('*')
        .eq('admin_id', user.id);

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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : products.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : lowStockProducts}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <BarChart className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : `₹${totalInventoryValue.toFixed(2)}`}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="all">All Products</TabsTrigger>
            <TabsTrigger value="low_stock">
              Low Stock
              {lowStockProducts > 0 && (
                <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                  {lowStockProducts}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="out_of_stock">
              Out of Stock
              {outOfStockProducts > 0 && (
                <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">
                  {outOfStockProducts}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
          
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
          {products.map((product) => {
            const inventory = product.inventory;
            const stockQuantity = inventory?.total_quantity || 0;
            const isLowStock = stockQuantity > 0 && stockQuantity < (product.low_stock_threshold || 10);
            const isOutOfStock = stockQuantity <= 0;

            return (
              <TableRow key={product.id}>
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