"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { supabase } from "@/app/lib/supabase";
import { useAuth } from "@/app/context/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarIcon, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { createBrowserClient } from "@supabase/ssr";

// Form schema for product inventory - simplified
const productInventorySchema = z.object({
  product_id: z.string().min(1, "Product is required"),
  total_quantity: z.coerce.number().min(0, "Quantity must be a positive number"),
  batch_number: z.string().min(1, "Batch number is required"),
  expiry_date: z.date().optional(),
  is_active: z.boolean().default(true),
  notes: z.string().optional(),
});

// Form schema for sample inventory
const sampleInventorySchema = z.object({
  product_id: z.string().min(1, "Product is required"),
  initial_quantity: z.coerce.number().min(0, "Initial quantity must be a positive number"),
  batch_number: z.string().min(1, "Batch number is required"),
  expiry_date: z.date().optional(),
  is_active: z.boolean().default(true),
});

type ProductInventoryFormValues = z.infer<typeof productInventorySchema>;
type SampleInventoryFormValues = z.infer<typeof sampleInventorySchema>;

interface Product {
  id: string;
  name: string;
}

export default function AddInventoryPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("product-inventory");
  const { user } = useAuth();

  // Initialize forms with proper type annotations
  const productForm = useForm<ProductInventoryFormValues>({
    resolver: zodResolver(productInventorySchema) as any,
    defaultValues: {
      product_id: "",
      total_quantity: 0,
      batch_number: "",
      notes: "",
      is_active: true,
    },
  });

  const sampleForm = useForm<SampleInventoryFormValues>({
    resolver: zodResolver(sampleInventorySchema) as any,
    defaultValues: {
      product_id: "",
      initial_quantity: 0,
      batch_number: "",
      is_active: true,
    },
  });

  // Fetch products on component mount
  useEffect(() => {
    const fetchProducts = async () => {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      console.log("Current user ID:", user.id);
      
      try {
        // Use createBrowserClient to ensure we're using the latest client
        const supabaseClient = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        // First, check if ANY products exist at all (without admin_id filter)
        const { data: allProducts, error: allProductsError } = await supabaseClient
          .from("products")
          .select("id, name, admin_id");
        
        console.log("All products (without filter):", allProducts?.length || 0);
        
        if (allProductsError) {
          console.error("Error fetching all products:", allProductsError);
        }
        
        // Now try with the admin_id filter
        const { data, error } = await supabaseClient
          .from("products")
          .select("id, name")
          .eq("admin_id", user.id);

        console.log("Products API response with admin_id filter:", { 
          filteredCount: data?.length || 0,
          userId: user.id,
          error: error ? error.message : null
        });

        if (error) {
          console.error("Error fetching products with filter:", error);
          toast({
            title: "Error",
            description: `Failed to fetch products: ${error.message}`,
            variant: "destructive",
          });
          return;
        }

        // Check if we got any products
        if (!data || data.length === 0) {
          console.log("No products found for this user ID:", user.id);
          
          // If no products found with filter but products exist without filter,
          // there might be a mismatch in admin_id
          if (allProducts && allProducts.length > 0) {
            console.log("Products exist but none match this user's admin_id. Sample admin_ids:", 
              allProducts.slice(0, 3).map((p: any) => p.admin_id).filter(Boolean).join(', '));
            
            toast({
              title: "Admin ID Mismatch",
              description: "Products exist but none match your user ID. Check admin_id values.",
            });
          } else {
            toast({
              title: "No Products",
              description: "No products found. Please add products first.",
            });
          }
        } else {
          console.log("Found products:", data.map((p: any) => `${p.id}: ${p.name}`).join(', '));
      }

      setProducts(data || []);
      } catch (err) {
        console.error("Exception when fetching products:", err);
        toast({
          title: "Error",
          description: "Failed to fetch products due to an unexpected error",
          variant: "destructive",
        });
      }
    };

    fetchProducts();
  }, [user]);

  // Handle product inventory form submission
  const onProductSubmit = async (values: ProductInventoryFormValues) => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User authentication required",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      
      console.log("Submitting product inventory with data:", {
        product_id: values.product_id,
        total_quantity: values.total_quantity,
        batch_number: values.batch_number,
        admin_id: user.id
      });
      
      // Create a fresh Supabase client with the current session to bypass RLS
      const supabaseClient = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      
      // Insert product inventory data - simplified and matching DB schema
      const { data, error } = await supabaseClient.from("product_inventory").insert([
        {
          product_id: values.product_id,
          total_quantity: values.total_quantity,
          batch_number: values.batch_number,
          expiry_date: values.expiry_date,
          is_active: values.is_active,
          notes: values.notes,
          admin_id: user.id,
          createdat: now,
          updatedat: now
        },
      ]).select();

      if (error) {
        console.error("Database error when inserting inventory:", error);
        throw new Error(error.message || "Failed to add inventory");
      }

      console.log("Successfully added inventory:", data);

      toast({
        title: "Success",
        description: "Product inventory has been added successfully",
      });

      router.push("/dashboard/inventory");
    } catch (error: any) {
      console.error("Error adding product inventory:", error);
      toast({
        title: "Error",
        description: `Failed to add product inventory: ${error.message || JSON.stringify(error)}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle sample inventory form submission
  const onSampleSubmit = async (values: SampleInventoryFormValues) => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User authentication required",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      
      // Create a fresh Supabase client with the current session to bypass RLS
      const supabaseClient = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      
      // Insert sample inventory data
      const { data, error } = await supabaseClient.from("sample_inventory").insert([
        {
          product_id: values.product_id,
          initial_quantity: values.initial_quantity,
          remaining_quantity: values.initial_quantity, // Initially, remaining = initial
          batch_number: values.batch_number,
          expiry_date: values.expiry_date,
          is_active: values.is_active,
          admin_id: user.id,
          createdat: now,
          updatedat: now
        },
      ]);

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Sample inventory has been added successfully",
      });

      router.push("/dashboard/inventory");
    } catch (error: any) {
      console.error("Error adding sample inventory:", error);
      toast({
        title: "Error",
        description: `Failed to add sample inventory: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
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
        <h1 className="text-3xl font-bold">Add Inventory</h1>
      </div>

      <Tabs defaultValue="product-inventory" onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="product-inventory">Product Inventory</TabsTrigger>
          <TabsTrigger value="sample-inventory">Sample Inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="product-inventory">
          <Card>
            <CardHeader>
              <CardTitle>Add Product Inventory</CardTitle>
              <CardDescription>
                Add new product inventory with details like quantity, batch number, and expiry date.
              </CardDescription>
            </CardHeader>
            <Form {...productForm}>
              <form onSubmit={productForm.handleSubmit(onProductSubmit as any)}>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Product Selection */}
                    <FormField
                      control={productForm.control as any}
                      name="product_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select product" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {products.length === 0 ? (
                                <SelectItem value="no-products" disabled>
                                  No products available
                                </SelectItem>
                              ) : (
                                products.map((product) => (
                                <SelectItem key={product.id} value={product.id}>
                                  {product.name}
                                </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {products.length === 0 ? "No products found. Please add products first." : ""}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Batch Number */}
                    <FormField
                      control={productForm.control as any}
                      name="batch_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Batch Number</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Expiry Date */}
                    <FormField
                      control={productForm.control as any}
                      name="expiry_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Expiry Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={`w-full justify-start text-left font-normal ${
                                    !field.value && "text-muted-foreground"
                                  }`}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormDescription>
                            Optional: Leave blank if not applicable
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Total Quantity */}
                    <FormField
                      control={productForm.control as any}
                      name="total_quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Quantity</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Active Status */}
                    <FormField
                      control={productForm.control as any}
                      name="is_active"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={field.onChange}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Active</FormLabel>
                            <FormDescription>
                              Uncheck to mark as inactive
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Notes */}
                  <FormField
                    control={productForm.control as any}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Additional information about this inventory item"
                            className="resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/dashboard/inventory")}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Save"}
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
        </TabsContent>

        <TabsContent value="sample-inventory">
          <Card>
            <CardHeader>
              <CardTitle>Add Sample Inventory</CardTitle>
              <CardDescription>
                Add new sample inventory for distribution to salespeople or stores.
              </CardDescription>
            </CardHeader>
            <Form {...sampleForm}>
              <form onSubmit={sampleForm.handleSubmit(onSampleSubmit as any)}>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Product Selection */}
                    <FormField
                      control={sampleForm.control as any}
                      name="product_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select product" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {products.length === 0 ? (
                                <SelectItem value="no-products" disabled>
                                  No products available
                                </SelectItem>
                              ) : (
                                products.map((product) => (
                                <SelectItem key={product.id} value={product.id}>
                                  {product.name}
                                </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {products.length === 0 ? "No products found. Please add products first." : ""}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Batch Number */}
                    <FormField
                      control={sampleForm.control as any}
                      name="batch_number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Batch Number</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Initial Quantity */}
                    <FormField
                      control={sampleForm.control as any}
                      name="initial_quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Initial Quantity</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Expiry Date */}
                    <FormField
                      control={sampleForm.control as any}
                      name="expiry_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Expiry Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={`w-full justify-start text-left font-normal ${
                                    !field.value && "text-muted-foreground"
                                  }`}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormDescription>
                            Optional: Leave blank if not applicable
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Active Status */}
                    <FormField
                      control={sampleForm.control as any}
                      name="is_active"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={field.onChange}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Active</FormLabel>
                            <FormDescription>
                              Uncheck to mark as inactive
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/dashboard/inventory")}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Save"}
                  </Button>
                </CardFooter>
              </form>
            </Form>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 