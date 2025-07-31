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
    if (store.category === 'General Trade' || store.category === 'general_trade') return storeTypeOptions.general_trade;
    if (store.category === 'Modern Trade' || store.category === 'modern_trade') return storeTypeOptions.modern_trade;
    
    // For legacy data - show all options if category doesn't match new format
    return [...storeTypeOptions.general_trade, ...storeTypeOptions.modern_trade];
  };
  
  // Map legacy day values to new lowercase format for dropdown display
  const getNormalizedVisitDay = () => {
    if (!store.visitday) return "";
    
    // Map lowercase days to capitalized (for display in dropdown)
    const dayMapping: Record<string, string> = {
      "monday": "Monday",
      "tuesday": "Tuesday",
      "wednesday": "Wednesday",
      "thursday": "Thursday",
      "friday": "Friday",
      "saturday": "Saturday",
      "sunday": "Sunday"
    };
    
    // If it's already capitalized, return as is, otherwise try to map from lowercase
    if (store.visitday.charAt(0) === store.visitday.charAt(0).toUpperCase()) {
      return store.visitday;
    }
    
    return dayMapping[store.visitday] || store.visitday;
  };
  
  // Map legacy frequency values to new lowercase format for dropdown display
  const getNormalizedVisitFrequency = () => {
    if (!store.visitfrequency) return "";
    
    // Map lowercase frequency to capitalized
    const frequencyMapping: Record<string, string> = {
      "daily": "Daily",
      "weekly": "Weekly",
      "biweekly": "Biweekly",
      "monthly": "Monthly",
      "quarterly": "Monthly" // Map quarterly to Monthly since it's not in allowed values
    };
    
    // If it's already capitalized, return as is, otherwise try to map from lowercase
    if (store.visitfrequency.charAt(0) === store.visitfrequency.charAt(0).toUpperCase()) {
      return store.visitfrequency;
    }
    
    return frequencyMapping[store.visitfrequency] || store.visitfrequency;
  };
  
  // Load the store data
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
          // Don't map category values anymore - use them directly
          let mappedCategory = data.category || "";
          
          setStore({
            name: data.name || "",
            address: data.address || "",
            city: data.city || "",
            state: data.state || "",
            postalcode: data.postalcode || "",
            contactperson: data.contactperson || "",
            contactnumber: data.contactnumber || "",
            email: data.email || "",
            category: mappedCategory,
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
            competitorpresence: data.competitorpresence || "",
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
    if (field === 'category') {
      // Reset store type when category changes, unless it's already a matching type
      let newStoreType = '';
      
      // Keep the store type if it matches the new category
      if ((value === 'General Trade' || value === 'general_trade') && store.storetype?.startsWith('gt_')) {
        newStoreType = store.storetype;
      } else if ((value === 'Modern Trade' || value === 'modern_trade') && store.storetype?.startsWith('mt_')) {
        newStoreType = store.storetype;
      }
      
      setStore(prev => ({
        ...prev,
        [field]: value,
        storetype: newStoreType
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
      // Use our API endpoint instead of direct Supabase call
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
      
      // Navigate back to stores page after successful save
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
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Merchandising & Layout</h2>
            
            <div>
              <Label htmlFor="shelfspace">Shelf Space</Label>
              <Input
                id="shelfspace"
                name="shelfspace"
                value={store.shelfspace}
                onChange={handleChange}
                placeholder="e.g. 2 shelves, 1.5m"
              />
            </div>
            
            <div>
              <Label htmlFor="numberofshelves">Number of Shelves</Label>
              <Input
                id="numberofshelves"
                name="numberofshelves"
                value={store.numberofshelves}
                onChange={handleChange}
                type="number"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                id="hasposm"
                checked={store.hasposm}
                onCheckedChange={(checked) => handleBooleanChange("hasposm", checked)}
              />
              <Label htmlFor="hasposm">Has POSM</Label>
            </div>
            
            <div>
              <Label htmlFor="availableposmspace">Available POSM Space</Label>
              <Input
                id="availableposmspace"
                name="availableposmspace"
                value={store.availableposmspace}
                onChange={handleChange}
                placeholder="e.g. 2 countertop displays"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                id="pricingcompliance"
                checked={store.pricingcompliance}
                onCheckedChange={(checked) => handleBooleanChange("pricingcompliance", checked)}
              />
              <Label htmlFor="pricingcompliance">Pricing Compliance</Label>
            </div>
            
            <div>
              <Label htmlFor="competitorpresence">Competitor Presence (JSON)</Label>
              <Textarea
                id="competitorpresence"
                name="competitorpresence"
                value={store.competitorpresence}
                onChange={handleChange}
                rows={3}
                placeholder='e.g. {"competitor1": 5, "competitor2": 2}'
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Visit & Traffic Information</h2>
            
            <div>
              <Label htmlFor="customersperday">Customers Per Day</Label>
              <Input
                id="customersperday"
                name="customersperday"
                value={store.customersperday}
                onChange={handleChange}
                type="number"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rushhourtimestart">Rush Hour Start</Label>
                <Input
                  id="rushhourtimestart"
                  name="rushhourtimestart"
                  value={store.rushhourtimestart}
                  onChange={handleChange}
                  type="time"
                />
              </div>
              <div>
                <Label htmlFor="rushhourtimeend">Rush Hour End</Label>
                <Input
                  id="rushhourtimeend"
                  name="rushhourtimeend"
                  value={store.rushhourtimeend}
                  onChange={handleChange}
                  type="time"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="visitday">Visit Day</Label>
              <Select 
                value={getNormalizedVisitDay()}
                onValueChange={(value) => handleSelectChange("visitday", value)}
              >
                <SelectTrigger id="visitday">
                  <SelectValue placeholder="Select visit day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Monday">Monday</SelectItem>
                  <SelectItem value="Tuesday">Tuesday</SelectItem>
                  <SelectItem value="Wednesday">Wednesday</SelectItem>
                  <SelectItem value="Thursday">Thursday</SelectItem>
                  <SelectItem value="Friday">Friday</SelectItem>
                  <SelectItem value="Saturday">Saturday</SelectItem>
                  <SelectItem value="Sunday">Sunday</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="visitfrequency">Visit Frequency</Label>
              <Select 
                value={getNormalizedVisitFrequency()}
                onValueChange={(value) => handleSelectChange("visitfrequency", value)}
              >
                <SelectTrigger id="visitfrequency">
                  <SelectValue placeholder="Select visit frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Daily">Daily</SelectItem>
                  <SelectItem value="Weekly">Weekly</SelectItem>
                  <SelectItem value="Biweekly">Biweekly</SelectItem>
                  <SelectItem value="Monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="preferredvisittime">Preferred Visit Time</Label>
              <Input
                id="preferredvisittime"
                name="preferredvisittime"
                value={store.preferredvisittime}
                onChange={handleChange}
                type="time"
              />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Permissions & Ratings</h2>
            
            <div className="flex items-center gap-2">
              <Switch
                id="hasvisitpermission"
                checked={store.hasvisitpermission}
                onCheckedChange={(checked) => handleBooleanChange("hasvisitpermission", checked)}
              />
              <Label htmlFor="hasvisitpermission">Has Visit Permission</Label>
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                id="hasmerchandisingpermission"
                checked={store.hasmerchandisingpermission}
                onCheckedChange={(checked) => handleBooleanChange("hasmerchandisingpermission", checked)}
              />
              <Label htmlFor="hasmerchandisingpermission">Has Merchandising Permission</Label>
            </div>
            
            <div>
              <Label htmlFor="potentialrating">Potential Rating (1-5)</Label>
              <Input
                id="potentialrating"
                name="potentialrating"
                value={store.potentialrating}
                onChange={handleChange}
                type="number"
                min="1"
                max="5"
              />
            </div>
            
            <div>
              <Label htmlFor="accessibilityrating">Accessibility Rating (1-5)</Label>
              <Input
                id="accessibilityrating"
                name="accessibilityrating"
                value={store.accessibilityrating}
                onChange={handleChange}
                type="number"
                min="1"
                max="5"
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Notes</h2>
            
            <div>
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                value={store.notes}
                onChange={handleChange}
                rows={10}
              />
            </div>
          </div>
        </div>
        
        <div className="space-y-4 pt-4 border-t">
          <h2 className="text-lg font-semibold">Store Photos</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="storeexteriorphoto">Exterior Photo URL</Label>
              <Input
                id="storeexteriorphoto"
                name="storeexteriorphoto"
                value={store.storeexteriorphoto}
                onChange={handleChange}
              />
              {store.storeexteriorphoto && (
                <div className="mt-2">
                  <img 
                    src={store.storeexteriorphoto} 
                    alt="Store Exterior" 
                    className="h-40 w-full object-cover rounded-md"
                  />
                </div>
              )}
            </div>
            
            <div>
              <Label htmlFor="storeinteriorphoto">Interior Photo URL</Label>
              <Input
                id="storeinteriorphoto"
                name="storeinteriorphoto"
                value={store.storeinteriorphoto}
                onChange={handleChange}
              />
              {store.storeinteriorphoto && (
                <div className="mt-2">
                  <img 
                    src={store.storeinteriorphoto} 
                    alt="Store Interior" 
                    className="h-40 w-full object-cover rounded-md"
                  />
                </div>
              )}
            </div>
            
            <div>
              <Label htmlFor="shelfphoto">Shelf Photo URL</Label>
              <Input
                id="shelfphoto"
                name="shelfphoto"
                value={store.shelfphoto}
                onChange={handleChange}
              />
              {store.shelfphoto && (
                <div className="mt-2">
                  <img 
                    src={store.shelfphoto} 
                    alt="Store Shelf" 
                    className="h-40 w-full object-cover rounded-md"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
} 