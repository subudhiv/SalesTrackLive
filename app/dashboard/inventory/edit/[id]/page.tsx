"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from '@supabase/ssr';
import { useAuth } from "@/app/context/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft } from "lucide-react";

export default function EditInventoryPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { user } = useAuth();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [productName, setProductName] = useState("");
  
  // Form state
  const [batchNumber, setBatchNumber] = useState("");
  const [quantity, setQuantity] = useState<number>(0);
  const [expiryDate, setExpiryDate] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState("");

  // Load inventory data
  useEffect(() => {
    async function fetchInventory() {
      if (!id || !user) return;
      
      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { data, error } = await supabase
          .from('product_inventory')
          .select(`
            *,
            product:products (name)
          `)
          .eq('id', id)
          .single();
          
        if (error) {
          console.error("Error fetching inventory:", error);
          toast({
            title: "Error",
            description: "Failed to load inventory data",
            variant: "destructive",
          });
          return;
        }
        
        if (data) {
          // Set form data
          setBatchNumber(data.batch_number || "");
          setQuantity(data.total_quantity || 0);
          setExpiryDate(data.expiry_date ? data.expiry_date.split('T')[0] : "");
          setIsActive(data.is_active !== false);
          setNotes(data.notes || "");
          
          // Set product name
          setProductName(data.product?.name || "Unknown Product");
        }
      } catch (err) {
        console.error("Error:", err);
      } finally {
        setLoading(false);
      }
    }
    
    fetchInventory();
  }, [id, user, toast]);
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!id || !user) {
      toast({
        title: "Error",
        description: "Missing inventory ID or user not authenticated",
        variant: "destructive",
      });
      return;
    }
    
    setSaving(true);
    
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      
      // Simple update with only the fields we need - no updatedat field
      const { error } = await supabase
        .from('product_inventory')
        .update({
          batch_number: batchNumber,
          total_quantity: quantity,
          expiry_date: expiryDate || null,
          is_active: isActive,
          notes: notes
          // Do not set updatedat - let the database handle it
        })
        .eq('id', id);
      
      if (error) {
        console.error("Update error:", error);
        toast({
          title: "Update Failed",
          description: error.message || "Failed to update inventory",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Success",
        description: "Inventory updated successfully",
      });
      
      // Go back to inventory list
      router.push('/dashboard/inventory');
      
    } catch (err: any) {
      console.error("Error:", err);
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };
  
  if (loading) {
    return <div className="p-6 text-center">Loading inventory data...</div>;
  }
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-2">
        <Button 
          variant="outline" 
          size="icon" 
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Edit Inventory: {productName}</h1>
      </div>
      
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Inventory Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="batch_number">Batch Number</Label>
                <Input
                  id="batch_number"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="expiry_date">Expiry Date</Label>
                <Input
                  id="expiry_date"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
              
              <div className="flex items-center gap-2 h-full pt-6">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4"
                />
                <Label htmlFor="is_active" className="cursor-pointer">Active</Label>
              </div>
            </div>
            
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
        
        <div className="mt-6 flex justify-end gap-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={() => router.back()}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
} 