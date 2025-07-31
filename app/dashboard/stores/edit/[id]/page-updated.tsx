"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Save } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type StoreFormData = {
  name: string;
  address: string;
  city: string;
  state: string;
  postalcode: string;
  contactperson: string;
  contactnumber: string;
  email: string;
  category: string;
  storetype: string;
  storesize: string;
  shelfspace: string;
  numberofshelves: string;
  customersperday: string;
  rushhourtimestart: string;
  rushhourtimeend: string;
  hasposm: boolean;
  availableposmspace: string;
  pricingcompliance: boolean;
  competitorpresence: string;
  visitday: string;
  visitfrequency: string;
  preferredvisittime: string;
  potentialrating: string;
  accessibilityrating: string;
  hasvisitpermission: boolean;
  hasmerchandisingpermission: boolean;
  storeexteriorphoto: string;
  storeinteriorphoto: string;
  shelfphoto: string;
  notes: string;
  status: 'active' | 'inactive' | 'pending';
  store_gst: string;
};

export default function EditStorePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [store, setStore] = useState<StoreFormData>({
    name: "",
    address: "",
    city: "",
    state: "",
    postalcode: "",
    contactperson: "",
    contactnumber: "",
    email: "",
    category: "",
    storetype: "",
    storesize: "",
    shelfspace: "",
    numberofshelves: "",
    customersperday: "",
    rushhourtimestart: "",
    rushhourtimeend: "",
    hasposm: false,
    availableposmspace: "",
    pricingcompliance: false,
    competitorpresence: "",
    visitday: "",
    visitfrequency: "",
    preferredvisittime: "",
    potentialrating: "",
    accessibilityrating: "",
    hasvisitpermission: false,
    hasmerchandisingpermission: false,
    storeexteriorphoto: "",
    storeinteriorphoto: "",
    shelfphoto: "",
    notes: "",
    status: "active",
    store_gst: ""
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchStore() {
      setLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('stores')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) {
          throw error;
        }
        
        if (data) {
          setStore({
            name: data.name || "",
            address: data.address || "",
            city: data.city || "",
            state: data.state || "",
            postalcode: data.postalcode || "",
            contactperson: data.contactperson || "",
            contactnumber: data.contactnumber || "",
            email: data.email || "",
            category: data.category || "",
            storetype: data.storetype || "",
            storesize: data.storesize || "",
            shelfspace: data.shelfspace || "",
            numberofshelves: data.numberofshelves || "",
            customersperday: data.customersperday || "",
            rushhourtimestart: data.rushhourtimestart || "",
            rushhourtimeend: data.rushhourtimeend || "",
            hasposm: data.hasposm || false,
            availableposmspace: data.availableposmspace || "",
            pricingcompliance: data.pricingcompliance || false,
            competitorpresence: typeof data.competitorpresence === 'object' 
              ? JSON.stringify(data.competitorpresence, null, 2) 
              : data.competitorpresence || "",
            visitday: data.visitday || "",
            visitfrequency: data.visitfrequency || "",
            preferredvisittime: data.preferredvisittime || "",
            potentialrating: data.potentialrating || "",
            accessibilityrating: data.accessibilityrating || "",
            hasvisitpermission: data.hasvisitpermission || false,
            hasmerchandisingpermission: data.hasmerchandisingpermission || false,
            storeexteriorphoto: data.storeexteriorphoto || "",
            storeinteriorphoto: data.storeinteriorphoto || "",
            shelfphoto: data.shelfphoto || "",
            notes: data.notes || "",
            status: data.status || "active",
            store_gst: data.store_gst || ""
          });
        }
      } catch (error: any) {
        console.error('Error fetching store:', error);
        setError('Failed to load store. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchStore();
    }
  }, [id]);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setStore(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSelectChange = (field: string, value: string) => {
    setStore(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  const handleStatusChange = (checked: boolean) => {
    setStore(prev => ({
      ...prev,
      status: checked ? 'active' : 'inactive'
    }));
  };
  
  const handleBooleanChange = (field: keyof StoreFormData, checked: boolean) => {
    setStore(prev => ({
      ...prev,
      [field]: checked
    }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    
    try {
      const response = await fetch('/api/stores/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          storeData: store
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to update store');
      }
      
      router.push('/dashboard/stores');
      router.refresh();
    } catch (error: any) {
      console.error('Error updating store:', error);
      setError('Failed to update store. Please try again.');
    } finally {
      setSaving(false);
    }
  };
  
  if (loading) {
    return <div className="p-6 text-center">Loading store information...</div>;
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
          <h1 className="text-3xl font-bold">Edit Store</h1>
        </div>
        <Button 
          onClick={handleSubmit} 
          disabled={saving}
        >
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
            <h2 className="text-lg font-semibold">Basic Information</h2>
            
            <div>
              <Label htmlFor="name">Store Name *</Label>
              <Input
                id="name"
                name="name"
                value={store.name}
                onChange={handleChange}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="category">Category</Label>
              <Select 
                value={store.category}
                onValueChange={(value) => handleSelectChange("category", value)}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="General Trade">General Trade</SelectItem>
                  <SelectItem value="Modern Trade">Modern Trade</SelectItem>
                  <SelectItem value="Specialty Store">Specialty Store</SelectItem>
                  <SelectItem value="Convenience Store">Convenience Store</SelectItem>
                  <SelectItem value="Supermarket">Supermarket</SelectItem>
                  <SelectItem value="Hypermarket">Hypermarket</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="storetype">Store Type</Label>
              <Select 
                value={store.storetype}
                onValueChange={(value) => handleSelectChange("storetype", value)}
              >
                <SelectTrigger id="storetype">
                  <SelectValue placeholder="Select store type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Retail">Retail</SelectItem>
                  <SelectItem value="Wholesale">Wholesale</SelectItem>
                  <SelectItem value="Distributor">Distributor</SelectItem>
                  <SelectItem value="Chain">Chain</SelectItem>
                  <SelectItem value="Independent">Independent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="storesize">Store Size</Label>
              <Select 
                value={store.storesize}
                onValueChange={(value) => handleSelectChange("storesize", value)}
              >
                <SelectTrigger id="storesize">
                  <SelectValue placeholder="Select store size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Small">Small</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Large">Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center gap-2 pt-2">
              <Switch
                id="status"
                checked={store.status === 'active'}
                onCheckedChange={handleStatusChange}
              />
              <Label htmlFor="status">Store is active</Label>
            </div>
          </div>
          
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Location & Contact</h2>
            
            <div>
              <Label htmlFor="address">Address *</Label>
              <Textarea
                id="address"
                name="address"
                value={store.address}
                onChange={handleChange}
                required
                rows={2}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  name="city"
                  value={store.city}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  name="state"
                  value={store.state}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="postalcode">Postal Code</Label>
              <Input
                id="postalcode"
                name="postalcode"
                value={store.postalcode}
                onChange={handleChange}
              />
            </div>
            
            <div>
              <Label htmlFor="store_gst">GST Number</Label>
              <Input
                id="store_gst"
                name="store_gst"
                value={store.store_gst}
                onChange={handleChange}
                placeholder="e.g., 22AAAAA0000A1Z5"
              />
            </div>
            
            <div>
              <Label htmlFor="contactperson">Contact Person</Label>
              <Input
                id="contactperson"
                name="contactperson"
                value={store.contactperson}
                onChange={handleChange}
              />
            </div>
            
            <div>
              <Label htmlFor="contactnumber">Contact Number</Label>
              <Input
                id="contactnumber"
                name="contactnumber"
                value={store.contactnumber}
                onChange={handleChange}
              />
            </div>
            
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={store.email}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
} 