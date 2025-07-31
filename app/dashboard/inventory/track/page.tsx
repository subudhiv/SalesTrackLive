"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, AlertTriangle, FileDown, FileUp, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";

interface InventoryMovement {
  id: string;
  inventory_id: string;
  inventory_type: "product" | "sample";
  product_id: string;
  product_name?: string;
  movement_type: "sale" | "return" | "adjustment" | "transfer";
  quantity: number;
  reference_id: string;
  reference_type: "order" | "visit" | "manual";
  notes: string | null;
  createdat: string;
  created_by: string;
  created_by_name?: string;
  products?: { name: string } | null;
  users?: { name: string } | null;
}

interface Product {
  id: string;
  name: string;
}

interface ProductInventory {
  id: string;
  product_id: string;
  product_name?: string;
  available_quantity: number;
  batch_number: string;
  warehouse_id: string;
  warehouse_name?: string;
  products?: { name: string } | null;
  warehouses?: { name: string } | null;
}

// Add types for Supabase query results
type SupabaseInventoryMovement = {
  id: string;
  inventory_id: string;
  inventory_type: "product" | "sample";
  product_id: string;
  movement_type: "sale" | "return" | "adjustment" | "transfer";
  quantity: number;
  reference_id: string;
  reference_type: "order" | "visit" | "manual";
  notes: string | null;
  createdat: string;
  created_by: string;
  products: { name: string } | null;
  users: { name: string } | null;
};

type SupabaseProductInventory = {
  id: string;
  product_id: string;
  available_quantity: number;
  batch_number: string;
  warehouse_id: string;
  products: { name: string } | null;
  warehouses: { name: string } | null;
};

export default function InventoryTrackPage() {
  const router = useRouter();
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productInventory, setProductInventory] = useState<ProductInventory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("all-products");
  const [selectedType, setSelectedType] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedInventory, setSelectedInventory] = useState("default-inventory");
  const [adjustmentQuantity, setAdjustmentQuantity] = useState(1);
  const [adjustmentType, setAdjustmentType] = useState("decrease");
  const [adjustmentNotes, setAdjustmentNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUsingPlaceholderData, setIsUsingPlaceholderData] = useState(false);

  // Format date for display
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "MMM d, yyyy h:mm a");
  };

  // Fetch inventory movement data
  const fetchMovements = async () => {
    setIsLoading(true);
    try {
      // Try to fetch from inventory_movements table
      const { data, error } = await supabase
        .from('inventory_movements')
        .select('*')
        .limit(1);

      // If the table doesn't exist, use placeholder data
      if (error && error.message.includes("does not exist")) {
        console.log("Note: inventory_movements table doesn't exist yet - using placeholder data");
        setIsUsingPlaceholderData(true);
        
        // Create placeholder data based on product_inventory
        const { data: inventoryData, error: inventoryError } = await supabase
          .from('product_inventory')
          .select('*')
          .order('updatedat', { ascending: false })
          .limit(100);

        if (inventoryError) {
          console.error("Error fetching product inventory for movements:", inventoryError.message || inventoryError);
          setMovements([]);
          return;
        }

        // Create placeholder movement data from inventory
        const placeholderMovements: InventoryMovement[] = inventoryData.map((item: any) => ({
          id: item.id,
          inventory_id: item.id,
          inventory_type: "product" as const,
          product_id: item.product_id,
          product_name: "Product #" + item.product_id.substring(0, 6),
          movement_type: "adjustment" as const,
          quantity: item.total_quantity,
          reference_id: "initial-stock",
          reference_type: "manual" as const,
          notes: "Initial inventory stock",
          createdat: item.createdat || new Date().toISOString(),
          created_by: "system",
          created_by_name: "System"
        }));

        setMovements(placeholderMovements);
      } else if (error) {
        // Handle other errors
        console.error("Error fetching inventory movements:", error.message || error);
        setMovements([]);
      } else {
        // Process the actual data if table exists
        const processedData = data.map((item: any) => ({
          ...item,
          product_name: 'Product #' + item.product_id.substring(0, 6),
          created_by_name: 'User #' + (item.created_by ? item.created_by.substring(0, 6) : 'System')
        }));

        setMovements(processedData);
      }
    } catch (error: any) {
      console.error("Error in fetchMovements:", error.message || error);
      setMovements([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch products
  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name')
        .order('name');

      if (error) {
        console.error("Error fetching products:", error.message || error);
        return;
      }

      // Ensure we have valid product data
      const validProducts = data?.filter(product => product && product.id && product.name) || [];
      
      if (validProducts.length === 0) {
        console.warn("No valid products found or empty products list returned");
      }
      
      setProducts(validProducts);
    } catch (error: any) {
      console.error("Error fetching products:", error.message || error);
    }
  };

  // Fetch product inventory
  const fetchProductInventory = async () => {
    try {
      const { data, error } = await supabase
        .from('product_inventory')
        .select('*')
        .eq('is_active', true)
        .order('batch_number');

      if (error) {
        console.error("Error fetching product inventory:", error.message || error);
        return;
      }

      // Get products to map names
      const { data: productsData } = await supabase
        .from('products')
        .select('id, name');
      
      const productsMap = new Map();
      if (productsData) {
        productsData.forEach((product: any) => {
          productsMap.set(product.id, product.name);
        });
      }

      // Process the data
      const processedData = data.map((item: any) => ({
        ...item,
        product_name: productsMap.get(item.product_id) || 'Unknown Product',
        warehouse_name: 'Warehouse #' + (item.warehouse_id ? item.warehouse_id.substring(0, 6) : 'Main')
      }));

      setProductInventory(processedData);
    } catch (error: any) {
      console.error("Error fetching product inventory:", error.message || error);
    }
  };

  // Fetch data on initial load
  useEffect(() => {
    fetchMovements();
    fetchProducts();
    fetchProductInventory();
  }, []);

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (isDialogOpen) {
      // If inventory items have loaded, set the first one as default
      if (productInventory.length > 0) {
        setSelectedInventory(productInventory[0].id);
      } else {
        setSelectedInventory("default-inventory");
      }
      setAdjustmentQuantity(1);
      setAdjustmentType("decrease");
      setAdjustmentNotes("");
    }
  }, [isDialogOpen, productInventory]);

  // Filter movements based on search and filters
  const filteredMovements = movements.filter(item => {
    // Search filter
    const matchesSearch = 
      !searchQuery || 
      (item.product_name && item.product_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.reference_id && item.reference_id.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // Product filter
    const matchesProduct = selectedProduct === "all-products" || item.product_id === selectedProduct;
    
    // Type filter
    const matchesType = selectedType === "all" || item.movement_type === selectedType;
    
    return matchesSearch && matchesProduct && matchesType;
  });

  // Handle manual inventory adjustment
  const handleAdjustment = async () => {
    if (selectedInventory === "default-inventory" || adjustmentQuantity <= 0 || !adjustmentNotes) {
      alert("Please fill in all fields correctly");
      return;
    }

    setIsSubmitting(true);
    try {
      // Find the selected inventory item
      const inventoryItem = productInventory.find(item => item.id === selectedInventory);
      if (!inventoryItem) {
        throw new Error("Inventory item not found");
      }

      // Calculate the new available quantity
      let newQuantity;
      if (adjustmentType === "decrease") {
        if (inventoryItem.available_quantity < adjustmentQuantity) {
          throw new Error("Adjustment quantity exceeds available quantity");
        }
        newQuantity = inventoryItem.available_quantity - adjustmentQuantity;
      } else {
        newQuantity = inventoryItem.available_quantity + adjustmentQuantity;
      }

      // Update the inventory item
      const { error: updateError } = await supabase
        .from('product_inventory')
        .update({ available_quantity: newQuantity })
        .eq('id', selectedInventory);

      if (updateError) {
        throw updateError;
      }

      // Record the movement
      const { error: movementError } = await supabase
        .from('inventory_movements')
        .insert([
          {
            inventory_id: selectedInventory,
            inventory_type: 'product',
            product_id: inventoryItem.product_id,
            movement_type: 'adjustment',
            quantity: adjustmentType === "decrease" ? -adjustmentQuantity : adjustmentQuantity,
            reference_id: 'manual-adjustment',
            reference_type: 'manual',
            notes: adjustmentNotes,
            created_by: (await supabase.auth.getUser()).data.user?.id || 'unknown',
          }
        ]);

      if (movementError) {
        throw movementError;
      }

      // Reset form and refresh data
      setIsDialogOpen(false);
      setSelectedInventory("default-inventory");
      setAdjustmentQuantity(0);
      setAdjustmentType("decrease");
      setAdjustmentNotes("");
      
      fetchProductInventory();
      fetchMovements();
      
      alert("Inventory adjustment recorded successfully");
    } catch (error: any) {
      console.error("Error adjusting inventory:", error);
      alert(`Error adjusting inventory: ${error.message || "Unknown error"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get movement type badge properties
  const getMovementTypeBadge = (type: string) => {
    switch (type) {
      case 'sale':
        return { label: "Sale", color: "destructive" as const };
      case 'return':
        return { label: "Return", color: "default" as const };
      case 'adjustment':
        return { label: "Adjustment", color: "secondary" as const };
      case 'transfer':
        return { label: "Transfer", color: "outline" as const };
      default:
        return { label: type, color: "default" as const };
    }
  };

  // Format reference type for display
  const formatReferenceType = (type: string, id: string) => {
    switch (type) {
      case 'order':
        return `Order #${id.substring(0, 8)}`;
      case 'visit':
        return `Visit #${id.substring(0, 8)}`;
      case 'manual':
        return 'Manual Adjustment';
      default:
        return id;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push("/dashboard/inventory")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold">Inventory Tracking</h1>
      </div>

      {isUsingPlaceholderData && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="h-5 w-5" />
              <p className="font-medium">The inventory_movements table has not been created yet.</p>
            </div>
            <p className="text-sm text-yellow-700 mt-2">
              Currently showing placeholder data from the product_inventory table. 
              To enable full tracking functionality, please create the inventory_movements table in your database.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Stock Decreases
            </CardTitle>
            <FileDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {movements.filter(m => m.quantity < 0).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Total stock reductions (sales & adjustments)
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Stock Increases
            </CardTitle>
            <FileUp className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {movements.filter(m => m.quantity > 0).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Total stock additions (returns & restocking)
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Sales Impact
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.abs(movements
                .filter(m => m.movement_type === 'sale')
                .reduce((sum, m) => sum + m.quantity, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Total units sold through orders
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Manual Adjustments
            </CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {movements.filter(m => m.movement_type === 'adjustment').length}
            </div>
            <p className="text-xs text-muted-foreground">
              Manual inventory corrections
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div className="w-full md:w-auto flex flex-col md:flex-row gap-4">
          <Input
            placeholder="Search by product, reference ID, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="md:w-64"
          />
          
          <Select value={selectedProduct} onValueChange={setSelectedProduct}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="Filter by product" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all-products">All Products</SelectItem>
              {products.map((product) => (
                <SelectItem key={product.id} value={product.id || "unknown-product"}>
                  {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-full md:w-40">
              <SelectValue placeholder="Movement type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="sale">Sales</SelectItem>
              <SelectItem value="return">Returns</SelectItem>
              <SelectItem value="adjustment">Adjustments</SelectItem>
              <SelectItem value="transfer">Transfers</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              Record Manual Adjustment
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Manual Inventory Adjustment</DialogTitle>
              <DialogDescription>
                Record a manual adjustment to inventory levels due to damage, loss, or finding additional stock.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="inventory" className="text-right text-sm">
                  Inventory Item
                </label>
                <div className="col-span-3">
                  <Select value={selectedInventory} onValueChange={setSelectedInventory}>
                    <SelectTrigger id="inventory">
                      <SelectValue placeholder="Select inventory item" />
                    </SelectTrigger>
                    <SelectContent>
                      {productInventory.length === 0 ? (
                        <SelectItem value="no-inventory">No inventory items available</SelectItem>
                      ) : (
                        productInventory.map((item) => (
                          <SelectItem key={item.id} value={item.id || "unknown-id"}>
                            {item.product_name} - Batch: {item.batch_number} - Available: {item.available_quantity}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="type" className="text-right text-sm">
                  Adjustment Type
                </label>
                <div className="col-span-3">
                  <Select value={adjustmentType} onValueChange={setAdjustmentType}>
                    <SelectTrigger id="type">
                      <SelectValue placeholder="Select adjustment type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="decrease">Decrease (Damage/Loss)</SelectItem>
                      <SelectItem value="increase">Increase (Found/Received)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="quantity" className="text-right text-sm">
                  Quantity
                </label>
                <Input
                  id="quantity"
                  type="number"
                  value={adjustmentQuantity}
                  onChange={(e) => setAdjustmentQuantity(parseInt(e.target.value) || 0)}
                  min={1}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <label htmlFor="notes" className="text-right text-sm">
                  Notes
                </label>
                <Input
                  id="notes"
                  value={adjustmentNotes}
                  onChange={(e) => setAdjustmentNotes(e.target.value)}
                  placeholder="Reason for adjustment"
                  className="col-span-3"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleAdjustment} disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Adjustment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Movement History</CardTitle>
          <CardDescription>
            Track all changes to inventory levels including sales, returns, and manual adjustments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="w-full h-12" />
              ))}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-center">Quantity</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Created By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMovements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-4 text-muted-foreground">
                        No inventory movements found matching your filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredMovements.map((item) => {
                      const typeBadge = getMovementTypeBadge(item.movement_type);
                      
                      return (
                        <TableRow key={item.id}>
                          <TableCell>{formatDate(item.createdat)}</TableCell>
                          <TableCell className="font-medium">{item.product_name}</TableCell>
                          <TableCell>
                            <Badge variant={typeBadge.color}>{typeBadge.label}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={item.quantity < 0 ? 'text-destructive' : 'text-success'}>
                              {item.quantity > 0 ? '+' : ''}{item.quantity}
                            </span>
                          </TableCell>
                          <TableCell>
                            {formatReferenceType(item.reference_type, item.reference_id)}
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {item.notes || "N/A"}
                          </TableCell>
                          <TableCell>{item.created_by_name}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 