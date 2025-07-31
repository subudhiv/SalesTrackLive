"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { uploadImageClient } from "@/app/lib/clientCloudinary";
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
import { ArrowLeft, Save, Upload, Image as ImageIcon, X } from "lucide-react";
import Image from "next/image";

export default function AddProductPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [product, setProduct] = useState({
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
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    // Handle different input types
    const newValue = type === 'number' ? parseFloat(value) : value;
    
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

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      setError(null);

      // Create a preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Upload to Cloudinary using client-side method
      const result = await uploadImageClient(file);
      
      // Update product state with the image URL
      setProduct(prev => ({
        ...prev,
        image: result.url
      }));
      
      console.log("Image uploaded successfully:", result);
    } catch (err: any) {
      console.error("Error uploading image:", err);
      setError(`Failed to upload image: ${err.message || "Unknown error"}`);
      setImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearImage = () => {
    setImagePreview(null);
    setProduct(prev => ({
      ...prev,
      image: ""
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    
    try {
      console.log("Submitting new product data:", product);
      
      // Convert mrp to a number to ensure it's properly formatted
      const mrpValue = parseFloat(product.mrp.toString());
      console.log("MRP value to save:", mrpValue);
      
      // Only include fields that exist in the database
      const { data, error } = await supabase
        .from('products')
        .insert({
          name: product.name,
          description: product.description,
          mrp: mrpValue,
          category: product.category,
          sku: product.sku,
          hsn_code: product.hsn_code,
          gst_percentage: product.gst_percentage,
          max_discount: product.max_discount,
          image: product.image,
          is_active: product.is_active
          // Let Supabase handle the timestamps automatically
        })
        .select();
      
      console.log("Supabase insert response:", { error, data });
      
      if (error) {
        console.error("Detailed error:", JSON.stringify(error));
        throw error;
      }
      
      // Navigate back to products page after successful save
      router.push('/dashboard/products');
      router.refresh();
    } catch (error: any) {
      console.error('Error adding product:', error);
      const errorMessage = error.message || error.details || JSON.stringify(error) || 'Unknown error';
      setError(`Failed to add product. Error: ${errorMessage}`);
    } finally {
      setSaving(false);
    }
  };
  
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
          <h1 className="text-3xl font-bold">Add New Product</h1>
        </div>
        <Button 
          onClick={handleSubmit} 
          disabled={saving || !product.name || product.mrp <= 0}
        >
          {saving ? "Saving..." : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Product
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
              <Label htmlFor="name">Product Name *</Label>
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
              <Label htmlFor="mrp">MRP (₹) *</Label>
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
              <Label htmlFor="image">Product Image</Label>
              <div className="mt-1 space-y-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  accept="image/*"
                  className="hidden"
                />

                {!imagePreview && !product.image ? (
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:border-gray-400 transition-colors"
                    onClick={triggerFileInput}
                  >
                    <ImageIcon className="h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">Click to upload product image</p>
                    <p className="text-xs text-gray-400 mt-1">JPG, PNG, or GIF up to 5MB</p>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="w-full h-48 relative overflow-hidden rounded-md border border-gray-200">
                      <Image 
                        src={imagePreview || product.image} 
                        alt="Product preview" 
                        fill
                        className="object-contain"
                      />
                    </div>
                    <div className="absolute top-2 right-2 flex gap-2">
                      <Button 
                        variant="destructive" 
                        size="icon" 
                        onClick={clearImage}
                        type="button"
                        className="h-8 w-8 rounded-full bg-red-500 hover:bg-red-600"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon" 
                        onClick={triggerFileInput}
                        type="button"
                        className="h-8 w-8 rounded-full bg-white"
                      >
                        <Upload className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {uploadingImage && (
                  <div className="text-sm text-blue-600 animate-pulse">
                    Uploading image to Cloudinary...
                  </div>
                )}
              </div>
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
        
        <div className="bg-blue-50 p-4 rounded border border-blue-200 text-blue-700">
          <h3 className="font-medium mb-2">Note:</h3>
          <p className="text-sm">
            Fields marked with * are required. Make sure to add a meaningful product name and price.
            <br />
            After adding the product, you can update its inventory or edit its details from the products list.
          </p>
        </div>
      </form>
    </div>
  );
} 