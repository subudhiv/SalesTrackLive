"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/components/ui/use-toast";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { ArrowLeft, Save } from "lucide-react";

export default function EditMerchandiserPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("basic");
  const [merchandiser, setMerchandiser] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Store all form values in a single state object
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    region: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    experience: '',
    education: '',
    assignedArea: '',
    transportMode: 'bike',
    bankDetails: '',
    emergencyContact: '',
    notes: ''
  });
  
  const { toast } = useToast();
  
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };
  
  useEffect(() => {
    const fetchMerchandiser = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch merchandiser via API
        const response = await fetch(`/api/profiles/${id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch merchandiser: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data) {
          throw new Error("Merchandiser not found");
        }
        
        console.log("Fetched merchandiser details:", data);
        setMerchandiser(data);
        
        // Initialize form data from merchandiser data
        setFormData({
          fullName: data.fullname || '',
          email: data.email || '',
          phone: data.phone || '',
          region: data.region || '',
          address: data.address || '',
          city: data.city || '',
          state: data.state || '',
          postalCode: data.postal_code || '',
          experience: data.experience_years || '',
          education: data.education || '',
          assignedArea: data.assigned_area || '',
          transportMode: data.transport_mode || 'bike',
          bankDetails: data.bank_details || '',
          emergencyContact: data.emergency_contact || '',
          notes: data.notes || ''
        });
      } catch (error) {
        console.error("Error fetching merchandiser:", error);
        setError(error instanceof Error ? error.message : "Failed to load merchandiser details");
      } finally {
        setIsLoading(false);
      }
    };
    
    if (id) {
      fetchMerchandiser();
    }
  }, [id]);
  
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    
    console.log("Submitting complete data:", formData);
    
    try {
      // Send data to the API endpoint
      const response = await fetch(`/api/merchandiser/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to update merchandiser');
      }

      // Check if we actually got data back
      if (!result.data || result.data.length === 0) {
        throw new Error('No data returned from update operation');
      }

      console.log("Update successful, received data:", result.data);
      alert("Merchandiser updated successfully!");
      
      // Navigate back to the salespeople page
      router.push("/dashboard/salespeople");
    } catch (error) {
      console.error("Error updating merchandiser:", error);
      setIsLoading(false);
      alert(`Failed to update merchandiser: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  if (isLoading && !merchandiser) {
    return (
      <div className="flex justify-center items-center min-h-[600px]">
        <p>Loading merchandiser details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[600px]">
        <p className="text-red-500 mb-4">{error}</p>
        <Button variant="outline" asChild>
          <a href="/dashboard/salespeople">Back to Merchandisers</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" asChild>
            <a href="/dashboard/salespeople">
              <ArrowLeft className="h-4 w-4" />
            </a>
          </Button>
          <h1 className="text-3xl font-bold">Edit Merchandiser</h1>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activeTab === "basic" ? "bg-primary text-white" : "bg-primary/20 text-primary"}`}>
              1
            </div>
            <div className="h-1 w-12 mx-2 bg-gray-200">
              <div className={`h-full bg-primary ${activeTab === "additional" ? "w-full" : "w-0"} transition-all duration-300`}></div>
            </div>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activeTab === "additional" ? "bg-primary text-white" : "bg-primary/20 text-primary"}`}>
              2
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            {activeTab === "basic" ? "Step 1 of 2" : "Step 2 of 2"}
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic">Basic Information</TabsTrigger>
          <TabsTrigger value="additional">Additional Details</TabsTrigger>
        </TabsList>
        
        <form onSubmit={handleSubmit}>
          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update the personal details of the merchandiser.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name*</Label>
                    <Input 
                      id="fullName" 
                      name="fullName" 
                      placeholder="John Doe" 
                      value={formData.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email*</Label>
                    <Input 
                      id="email" 
                      name="email" 
                      type="email" 
                      placeholder="john.doe@example.com" 
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      required 
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number*</Label>
                    <Input 
                      id="phone" 
                      name="phone" 
                      placeholder="+1 (555) 000-0000" 
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="region">Region*</Label>
                    <Select 
                      name="region" 
                      value={formData.region} 
                      onValueChange={(value) => handleInputChange('region', value)} 
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="north">North</SelectItem>
                        <SelectItem value="south">South</SelectItem>
                        <SelectItem value="east">East</SelectItem>
                        <SelectItem value="west">West</SelectItem>
                        <SelectItem value="central">Central</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Address*</Label>
                  <Textarea 
                    id="address" 
                    name="address" 
                    placeholder="123 Main St" 
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    required 
                  />
                </div>
                
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="city">City*</Label>
                    <Input 
                      id="city" 
                      name="city" 
                      placeholder="Anytown" 
                      value={formData.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State*</Label>
                    <Input 
                      id="state" 
                      name="state" 
                      placeholder="State" 
                      value={formData.state}
                      onChange={(e) => handleInputChange('state', e.target.value)}
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postalCode">Postal Code*</Label>
                    <Input 
                      id="postalCode" 
                      name="postalCode" 
                      placeholder="12345" 
                      value={formData.postalCode}
                      onChange={(e) => handleInputChange('postalCode', e.target.value)}
                      required 
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/dashboard/salespeople")}
                >
                  Cancel
                </Button>
                <div className="space-x-2">
                  <Button 
                    type="submit"
                    variant="outline"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" /> Save
                      </>
                    )}
                  </Button>
                  <Button 
                    type="button"
                    onClick={() => handleTabChange("additional")}
                  >
                    Next: Additional Details
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="additional" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Assignment Details</CardTitle>
                <CardDescription>
                  Update the area assignment and transportation details.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="assignedArea">Assigned Area/Beat*</Label>
                  <Textarea 
                    id="assignedArea" 
                    name="assignedArea" 
                    placeholder="Describe the specific area or beat assigned to this merchandiser" 
                    value={formData.assignedArea}
                    onChange={(e) => handleInputChange('assignedArea', e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="transportMode">Transport Mode*</Label>
                  <Select 
                    name="transportMode" 
                    value={formData.transportMode} 
                    onValueChange={(value) => handleInputChange('transportMode', value)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select transport mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bike">Bike</SelectItem>
                      <SelectItem value="car">Car</SelectItem>
                      <SelectItem value="public">Public Transport</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="experience">Years of Experience</Label>
                    <Select 
                      name="experience" 
                      value={formData.experience} 
                      onValueChange={(value) => handleInputChange('experience', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select experience" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0-1">0-1 years</SelectItem>
                        <SelectItem value="1-3">1-3 years</SelectItem>
                        <SelectItem value="3-5">3-5 years</SelectItem>
                        <SelectItem value="5+">5+ years</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="education">Education</Label>
                    <Select 
                      name="education" 
                      value={formData.education} 
                      onValueChange={(value) => handleInputChange('education', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select education" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="highschool">High School</SelectItem>
                        <SelectItem value="diploma">Diploma</SelectItem>
                        <SelectItem value="bachelors">Bachelor's Degree</SelectItem>
                        <SelectItem value="masters">Master's Degree</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Other Details</CardTitle>
                <CardDescription>
                  Update bank details and emergency contact information.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bankDetails">Bank Account Details</Label>
                  <Textarea 
                    id="bankDetails" 
                    name="bankDetails" 
                    placeholder="Bank name, account number, IFSC code, etc."
                    value={formData.bankDetails}
                    onChange={(e) => handleInputChange('bankDetails', e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  <Input 
                    id="emergencyContact" 
                    name="emergencyContact" 
                    placeholder="Name and phone number"
                    value={formData.emergencyContact}
                    onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea 
                    id="notes" 
                    name="notes" 
                    placeholder="Any additional information or special requirements"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleTabChange("basic")}
                  disabled={isLoading}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back to Basic Info
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" /> Save Changes
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </form>
      </Tabs>
    </div>
  );
} 