"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, Upload, Save } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface CompanySettings {
  id?: string;
  name: string;
  logo: string;
  address: string;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
  email: string;
  website: string;
  gst: string;
  state_code: string;
  bank_name: string;
  bank_account: string;
  bank_ifsc: string;
}

export default function CompanySettingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [settings, setSettings] = useState<CompanySettings>({
    name: "",
    logo: "",
    address: "",
    city: "",
    state: "",
    postal_code: "",
    phone: "",
    email: "",
    website: "",
    gst: "",
    state_code: "",
    bank_name: "",
    bank_account: "",
    bank_ifsc: ""
  });
  
  // Create a Supabase client for client-side use
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  // Fetch current settings
  useEffect(() => {
    async function fetchSettings() {
      try {
        // Get the current user's ID from the session
        const { data: { session } } = await supabaseClient.auth.getSession();
        
        if (!session || !session.user) {
          console.error("No authenticated session found");
          throw new Error("You must be logged in to access company settings");
        }
        
        const userId = session.user.id;
        console.log("Using authenticated user ID for fetch:", userId);
        
        // Fetch settings for this user
        const { data, error } = await supabaseClient
          .from('company_settings')
          .select('*')
          .eq('admin_id', userId)
          .single();
        
        if (error && error.code !== 'PGRST116') {
          console.error("Error fetching settings:", error);
          throw new Error(`Failed to fetch settings: ${error.message}`);
        }
        
        if (data) {
          console.log("Found company settings:", data);
          setSettings(data);
        } else {
          console.log("No company settings found for user ID:", userId);
        }
      } catch (error) {
        console.error("Error fetching company settings:", error);
        toast({
          title: "Error",
          description: "Failed to load company settings",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchSettings();
  }, [toast, supabaseClient]);
  
  // Handle form input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle logo upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) {
      return;
    }
    
    const file = e.target.files[0];
    
    // Check file size (max 1MB)
    if (file.size > 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Logo image must be less than 1MB",
        variant: "destructive"
      });
      return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'ml_default'); // Use your Cloudinary upload preset
    
    try {
      setIsUploading(true);
      toast({
        title: "Uploading logo...",
        description: "Please wait while we upload your logo and update settings."
      });
      
      // First, delete the old logo from Cloudinary if it exists
      if (settings.logo && settings.logo.includes('cloudinary.com')) {
        try {
          // Extract public_id from the URL
          const urlParts = settings.logo.split('/');
          const filenameWithExtension = urlParts[urlParts.length - 1];
          const publicId = filenameWithExtension.split('.')[0]; // Remove extension
          
          console.log("Deleting old logo with public_id:", publicId);
          
          // Delete from Cloudinary
          const deleteResponse = await fetch('/api/delete-cloudinary-image', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ public_id: publicId }),
          });
          
          if (deleteResponse.ok) {
            console.log("Old logo deleted successfully");
          } else {
            console.warn("Failed to delete old logo, but continuing with upload");
          }
        } catch (deleteError) {
          console.warn("Error deleting old logo:", deleteError);
          // Continue with upload even if deletion fails
        }
      }
      
      // Upload new image to Cloudinary
      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`, 
        {
          method: 'POST',
          body: formData
        }
      );
      
      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        throw new Error(`Failed to upload image: ${errorText}`);
      }
      
      const uploadData = await uploadResponse.json();
      console.log("Cloudinary upload response:", uploadData);
      
      if (!uploadData.secure_url) {
        throw new Error("No secure URL returned from Cloudinary");
      }
      
      // Get the current user's ID from the session
      const { data: { session } } = await supabaseClient.auth.getSession();
      
      if (!session || !session.user) {
        throw new Error("You must be logged in to update company settings");
      }
      
      const userId = session.user.id;
      
      // Update the logo URL in the database immediately
      const { data: existingSettings } = await supabaseClient
        .from('company_settings')
        .select('id')
        .eq('admin_id', userId)
        .single();
      
      if (existingSettings) {
        // Update existing settings
        const { error: updateError } = await supabaseClient
          .from('company_settings')
          .update({
            logo: uploadData.secure_url
          })
          .eq('id', existingSettings.id);
        
        if (updateError) {
          console.error("Error updating logo in database:", updateError);
          throw new Error(`Failed to update logo in database: ${updateError.message}`);
        }
      } else {
        // Create new settings with logo
        const { error: insertError } = await supabaseClient
          .from('company_settings')
          .insert([
            {
              admin_id: userId,
              logo: uploadData.secure_url,
              name: settings.name || "Company Name",
              address: settings.address || "",
              city: settings.city || "",
              state: settings.state || "",
              postal_code: settings.postal_code || "",
              phone: settings.phone || "",
              email: settings.email || "",
              website: settings.website || "",
              gst: settings.gst || "",
              state_code: settings.state_code || "",
              bank_name: settings.bank_name || "",
              bank_account: settings.bank_account || "",
              bank_ifsc: settings.bank_ifsc || ""
            }
          ]);
        
        if (insertError) {
          console.error("Error inserting logo in database:", insertError);
          throw new Error(`Failed to insert logo in database: ${insertError.message}`);
        }
      }
      
      // Set the logo URL in the state
      setSettings(prev => ({
        ...prev,
        logo: uploadData.secure_url
      }));
      
      toast({
        title: "Logo updated successfully",
        description: "Your company logo has been uploaded and settings updated."
      });
    } catch (error) {
      console.error('Error uploading logo:', error);
      toast({
        title: "Upload failed",
        description: `There was an error uploading your logo: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };
  
  // Save settings
  const handleSave = async () => {
    try {
      setIsSaving(true);
      
      // Basic validation
      if (!settings.name) {
        toast({
          title: "Validation error",
          description: "Company name is required",
          variant: "destructive"
        });
        return;
      }

      // Get the current user's ID from the session
      const { data: { session } } = await supabaseClient.auth.getSession();
      
      if (!session || !session.user) {
        throw new Error("You must be logged in to save company settings");
      }
      
      const userId = session.user.id;
      console.log("Using authenticated user ID:", userId);
      
      // Check if settings already exist
      const { data: existingSettings } = await supabaseClient
        .from('company_settings')
        .select('id')
        .eq('admin_id', userId)
        .single();
      
      let result;
      
      if (existingSettings) {
        // Update existing settings
        const { data, error } = await supabaseClient
          .from('company_settings')
          .update({
            name: settings.name,
            logo: settings.logo,
            address: settings.address,
            city: settings.city,
            state: settings.state,
            postal_code: settings.postal_code,
            phone: settings.phone,
            email: settings.email,
            website: settings.website,
            gst: settings.gst,
            state_code: settings.state_code,
            bank_name: settings.bank_name,
            bank_account: settings.bank_account,
            bank_ifsc: settings.bank_ifsc
          })
          .eq('id', existingSettings.id)
          .select()
          .single();
        
        if (error) {
          console.error("Error updating settings:", error);
          throw new Error(`Failed to update settings: ${error.message}`);
        }
        
        result = data;
      } else {
        // Insert new settings
        const { data, error } = await supabaseClient
          .from('company_settings')
          .insert([
            {
              admin_id: userId, // Add the admin_id to satisfy RLS policy
              name: settings.name,
              logo: settings.logo,
              address: settings.address,
              city: settings.city,
              state: settings.state,
              postal_code: settings.postal_code,
              phone: settings.phone,
              email: settings.email,
              website: settings.website,
              gst: settings.gst,
              state_code: settings.state_code,
              bank_name: settings.bank_name,
              bank_account: settings.bank_account,
              bank_ifsc: settings.bank_ifsc
            }
          ])
          .select()
          .single();
        
        if (error) {
          console.error("Error inserting settings:", error);
          throw new Error(`Failed to insert settings: ${error.message}`);
        }
        
        result = data;
      }
      
      // Update state with saved data
      setSettings(result);
      
      toast({
        title: "Settings saved",
        description: "Your company settings have been updated."
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: `Failed to save company settings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="icon" onClick={() => router.push('/dashboard/settings')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">Company Settings</h1>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={isSaving}
        >
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {!isSaving && <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Company Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Company Name</Label>
                <Input 
                  id="name" 
                  name="name"
                  value={settings.name}
                  onChange={handleChange}
                  placeholder="Your company name"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="address">Address</Label>
                <Textarea 
                  id="address" 
                  name="address"
                  value={settings.address}
                  onChange={handleChange}
                  placeholder="Street address"
                  rows={2}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input 
                    id="city" 
                    name="city"
                    value={settings.city}
                    onChange={handleChange}
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input 
                    id="state" 
                    name="state"
                    value={settings.state}
                    onChange={handleChange}
                    placeholder="State"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="postal_code">Postal Code</Label>
                <Input 
                  id="postal_code" 
                  name="postal_code"
                  value={settings.postal_code}
                  onChange={handleChange}
                  placeholder="Postal code"
                />
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input 
                  id="phone" 
                  name="phone"
                  value={settings.phone}
                  onChange={handleChange}
                  placeholder="Phone number"
                />
              </div>
              
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input 
                  id="email" 
                  name="email"
                  type="email"
                  value={settings.email}
                  onChange={handleChange}
                  placeholder="Email address"
                />
              </div>
              
              <div>
                <Label htmlFor="website">Website</Label>
                <Input 
                  id="website" 
                  name="website"
                  value={settings.website}
                  onChange={handleChange}
                  placeholder="Website URL"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gst">GSTIN</Label>
                  <Input 
                    id="gst" 
                    name="gst"
                    value={settings.gst}
                    onChange={handleChange}
                    placeholder="GST Number"
                  />
                </div>
                <div>
                  <Label htmlFor="state_code">State Code</Label>
                  <Input 
                    id="state_code" 
                    name="state_code"
                    value={settings.state_code}
                    onChange={handleChange}
                    placeholder="State code (e.g., TN)"
                  />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Company Logo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="border rounded-md p-2 w-40 h-40 flex items-center justify-center bg-gray-50">
                {settings.logo ? (
                  <img 
                    src={settings.logo} 
                    alt="Company Logo" 
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <div className="text-gray-400 text-sm text-center">No logo uploaded</div>
                )}
              </div>
              
              <div>
                <Label htmlFor="logo" className="sr-only">Upload Logo</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="logo"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                    disabled={isUploading}
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => document.getElementById('logo')?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload New Logo
                      </>
                    )}
                  </Button>
                  
                  {settings.logo && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setSettings(prev => ({ ...prev, logo: "" }))}
                      disabled={isUploading}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Recommended size: 400x400px. Max size: 1MB
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Banking Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input 
                  id="bank_name" 
                  name="bank_name"
                  value={settings.bank_name}
                  onChange={handleChange}
                  placeholder="Bank name"
                />
              </div>
              
              <div>
                <Label htmlFor="bank_account">Account Number</Label>
                <Input 
                  id="bank_account" 
                  name="bank_account"
                  value={settings.bank_account}
                  onChange={handleChange}
                  placeholder="Account number"
                />
              </div>
              
              <div>
                <Label htmlFor="bank_ifsc">IFSC Code</Label>
                <Input 
                  id="bank_ifsc" 
                  name="bank_ifsc"
                  value={settings.bank_ifsc}
                  onChange={handleChange}
                  placeholder="IFSC code"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 