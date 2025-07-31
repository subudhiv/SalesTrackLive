"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  status: 'active' | 'inactive' | 'pending';
  store_gst: string;
  visitday: string;
  visitfrequency: string;
};

export default function AddStorePage() {
  const router = useRouter();
  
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
    status: "active",
    store_gst: "",
    visitday: "",
    visitfrequency: ""
  });
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Store type options based on category
  const storeTypeOptions = {
    general_trade: [
      { value: 'gt_kirana', label: 'GT - Kirana Store' },
      { value: 'gt_provision', label: 'GT - Provision Store' },
      { value: 'gt_medical', label: 'GT - Medical Store/Pharmacy' },
      { value: 'gt_stationery', label: 'GT - Stationery Store' },
      { value: 'gt_panshop', label: 'GT - Pan Shop/Kiosk' },
      { value: 'gt_wholesale', label: 'GT - Wholesale Store' },
      { value: 'gt_bakery', label: 'GT - Bakery & Sweet Shop' },
      { value: 'gt_fruits', label: 'GT - Fruits & Vegetable Vendor' },
      { value: 'gt_mobile', label: 'GT - Mobile/General Service Shop' }
    ],
    modern_trade: [
      { value: 'mt_supermarket', label: 'MT - Supermarket' },
      { value: 'mt_hypermarket', label: 'MT - Hypermarket' },
      { value: 'mt_convenience', label: 'MT - Convenience Store' },
      { value: 'mt_wholesale', label: 'MT - Cash & Carry/Wholesale Chain' },
      { value: 'mt_department', label: 'MT - Departmental Store' },
      { value: 'mt_pharmacy', label: 'MT - Pharmacy Chain' },
      { value: 'mt_bakery', label: 'MT - Modern Bakery/QSR Chain' },
      { value: 'mt_ecommerce', label: 'MT - E-commerce Fulfillment Store' }
    ]
  };
  
  // Get the current store type options based on selected category
  const getCurrentStoreTypeOptions = () => {
    if (store.category === 'General Trade') return storeTypeOptions.general_trade;
    if (store.category === 'Modern Trade') return storeTypeOptions.modern_trade;
    return [];
  };
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setStore(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSelectChange = (field: string, value: string) => {
    if (field === 'category') {
      // Reset store type when category changes
      setStore(prev => ({
        ...prev,
        [field]: value,
        storetype: ''
      }));
    } else {
      setStore(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };
  
  const handleStatusChange = (checked: boolean) => {
    setStore(prev => ({
      ...prev,
      status: checked ? 'active' : 'inactive'
    }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    
    try {
      // Call our API endpoint to add the store
      const response = await fetch('/api/stores/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          storeData: store
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to add store');
      }
      
      // Navigate back to stores page after successful save
      router.push('/dashboard/stores');
      router.refresh();
    } catch (error: any) {
      console.error('Error adding store:', error);
      setError('Failed to add store. Please try again.');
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
          <h1 className="text-3xl font-bold">Add New Store</h1>
        </div>
        <Button 
          onClick={handleSubmit} 
          disabled={saving || !store.name || !store.address || !store.city || !store.state}
        >
          {saving ? "Saving..." : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Store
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
                  <SelectItem value="Pharmacy">Pharmacy</SelectItem>
                  <SelectItem value="Highway Store">Highway Store</SelectItem>
                  <SelectItem value="Petrol Pump store">Petrol Pump store</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="storetype">Store Type</Label>
              <Select 
                value={store.storetype}
                onValueChange={(value) => handleSelectChange("storetype", value)}
                disabled={!store.category}
              >
                <SelectTrigger id="storetype">
                  <SelectValue placeholder={store.category ? "Select store type" : "Select a category first"} />
                </SelectTrigger>
                <SelectContent>
                  {getCurrentStoreTypeOptions().map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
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
                  <SelectItem value="small">Small</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="large">Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="visitday">Visit Day</Label>
              <Select 
                value={store.visitday}
                onValueChange={(value) => handleSelectChange("visitday", value)}
              >
                <SelectTrigger id="visitday">
                  <SelectValue placeholder="Select visit day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monday">Monday</SelectItem>
                  <SelectItem value="tuesday">Tuesday</SelectItem>
                  <SelectItem value="wednesday">Wednesday</SelectItem>
                  <SelectItem value="thursday">Thursday</SelectItem>
                  <SelectItem value="friday">Friday</SelectItem>
                  <SelectItem value="saturday">Saturday</SelectItem>
                  <SelectItem value="sunday">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="visitfrequency">Visit Frequency</Label>
              <Select 
                value={store.visitfrequency}
                onValueChange={(value) => handleSelectChange("visitfrequency", value)}
              >
                <SelectTrigger id="visitfrequency">
                  <SelectValue placeholder="Select visit frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Biweekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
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
        
        <div className="bg-blue-50 p-4 rounded border border-blue-200 text-blue-700">
          <h3 className="font-medium mb-2">Note:</h3>
          <p className="text-sm">
            Fields marked with * are required. You can update more store details after creation.
          </p>
        </div>
      </form>
    </div>
  );
} 