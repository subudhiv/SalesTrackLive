"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase, Product } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Save } from "lucide-react";

type ProductFormData = {
  name: string;
  description: string;
  mrp: number;
  category: string;
  sku: string;
  hsn_code: string;
  gst_percentage: number;
  max_discount: number;
  image: string;
  is_active: boolean;
};

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [product, setProduct] = useState<ProductFormData>({
    name: "",
    description: "",
    mrp: 0,
    category: "",
    sku: "",
    hsn_code: "",
    gst_percentage: 0,
    max_discount: 0,
    image: "",
    is_active: true,
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchProduct() {
      setLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) {
          throw error;
        }
        
        if (data) {
          setProduct({
            name: data.name || "",
            description: data.description || "",
            mrp: data.mrp || 0,
            category: data.category || "",
            sku: data.sku || "",
            hsn_code: data.hsn_code || "",
            gst_percentage: data.gst_percentage || 0,
            max_discount: data.max_discount || 0,
            image: data.image || "",
            is_active: data.is_active !== false, // default to true if undefined
          });
        }
      } catch (error: any) {
        console.error('Error fetching product:', error);
        setError('Failed to load product. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchProduct();
    }
  }, [id]);
  
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    // Handle different input types
    const newValue = type === 'checkbox' ? checked : 
                    type === 'number' ? parseFloat(value) : value;
    
    setProduct(prev => ({
      ...prev,
      [name]: newValue
    }));
  };
  
  const handleSwitchChange = (checked: boolean) => {
    setProduct(prev => ({
      ...prev,
      is_active: checked
    }));
  };
  
  const handleSelectChange = (value: string) => {
    setProduct(prev => ({
      ...prev,
      category: value
    }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    
    try {
      console.log("Submitting product data:", product);
      
      // Convert mrp to a number to ensure it's properly formatted
      const mrpValue = parseFloat(product.mrp.toString());
      const productData = {
        ...product,
        mrp: mrpValue
      };
      
      // Use our server-side API endpoint to handle the update
      const response = await fetch('/api/products/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          productData
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to update product');
      }
      
      console.log("API update response:", result);
      
      // Navigate back to products page after successful save
      router.push('/dashboard/products');
      router.refresh();
    } catch (error: any) {
      console.error('Error updating product:', error);
      const errorMessage = error.message || 'Unknown error';
      setError(`Failed to update product. Error: ${errorMessage}`);
    } finally {
      setSaving(false);
    }
  };
  
  if (loading) {
    return <div className="p-6 text-center">Loading product information...</div>;
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Edit Product</h1>
        </div>
        <Button onClick={handleSubmit} disabled={saving}>
          {saving ? "Saving..." : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Product Name</Label>
              <Input
                id="name"
                name="name"
                value={product.name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={product.description}
                onChange={handleChange}
                rows={4}
              />
            </div>
            
            <div>
              <Label htmlFor="mrp">MRP (₹)</Label>
              <Input
                id="mrp"
                name="mrp"
                type="number"
                value={product.mrp}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
              />
            </div>
            
            <div>
              <Label htmlFor="category">Category</Label>
              <Select 
                value={product.category}
                onValueChange={handleSelectChange}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Uncategorized">Uncategorized</SelectItem>
                  <SelectItem value="Beverages">Beverages</SelectItem>
                  <SelectItem value="Food">Food</SelectItem>
                  <SelectItem value="Health & Beauty">Health & Beauty</SelectItem>
                  <SelectItem value="Electronics">Electronics</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                name="sku"
                value={product.sku}
                onChange={handleChange}
              />
            </div>
            
            <div>
              <Label htmlFor="hsn_code">HSN Code</Label>
              <Input
                id="hsn_code"
                name="hsn_code"
                value={product.hsn_code}
                onChange={handleChange}
                placeholder="e.g., 1704"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Harmonized System Nomenclature code for GST
              </p>
            </div>
            
            <div>
              <Label htmlFor="gst_percentage">GST Percentage (%)</Label>
              <Input
                id="gst_percentage"
                name="gst_percentage"
                type="number"
                value={product.gst_percentage}
                onChange={handleChange}
                min="0"
                max="100"
                step="0.01"
              />
              <p className="text-xs text-muted-foreground mt-1">
                GST percentage applicable to this product
              </p>
            </div>
            
            <div>
              <Label htmlFor="max_discount">Max Discount (%)</Label>
              <Input
                id="max_discount"
                name="max_discount"
                type="number"
                value={product.max_discount}
                onChange={handleChange}
                min="0"
                max="100"
              />
            </div>
            
            <div>
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                name="image"
                value={product.image}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
              />
            </div>
            
            <div className="flex items-center gap-2 pt-4">
              <Switch
                id="is_active"
                checked={product.is_active}
                onCheckedChange={handleSwitchChange}
              />
              <Label htmlFor="is_active">Product is active</Label>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
} 