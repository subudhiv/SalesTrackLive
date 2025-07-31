"use client";

import { redirect } from "next/navigation";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft, Save } from "lucide-react";
import { supabase } from "@/app/lib/supabase";
import { nanoid } from "nanoid";
import { useState, ChangeEvent } from "react";

export default function AddMerchandiserPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("basic");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form data state to persist values between tab switches
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    region: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    experience: "",
    education: "",
    assignedArea: "",
    transportMode: "bike", // Default value
    bankDetails: "",
    emergencyContact: "",
    notes: ""
  });
  
  // Handle form field changes
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle select changes
  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };
  
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    
    try {
      // Validate required fields
      if (!formData.fullName || !formData.email || !formData.phone || !formData.region || 
          !formData.address || !formData.city || !formData.state) {
        setFormError("Please fill in all required fields");
        setIsSubmitting(false);
        return;
      }

      // Send data to the API endpoint
      console.log('Sending request to API endpoint...');
      console.log('API URL:', '/api/merchandiser');
      console.log('Request data:', JSON.stringify(formData, null, 2));
      
      // Try to use the test endpoint first to verify API routes are working
      try {
        const testResponse = await fetch('/api/test');
        console.log('Test API response status:', testResponse.status);
        if (!testResponse.ok) {
          console.warn('Test API not responding correctly - API routes may not be working');
        } else {
          console.log('Test API working correctly');
        }
      } catch (testError) {
        console.error('Error testing API endpoint:', testError);
      }
      
      const response = await fetch('/api/merchandiser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      // Get response as text first to debug
      const responseText = await response.text();
      console.log('API raw response:', responseText);
      
      // Now try to parse it as JSON if possible
      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('Failed to parse response as JSON:', parseError);
        setFormError(`The server returned an invalid response. Please try again later.`);
        setIsSubmitting(false);
        return;
      }
      
      if (!response.ok) {
        console.error('API error response:', {
          status: response.status,
          statusText: response.statusText,
          data: result
        });
        
        // Special handling for duplicate email error
        if (response.status === 400 && result.error && result.error.includes("already exists")) {
          setFormError(result.error);
        } else if (result.error) {
          // Display any other error message from the server
          setFormError(result.error);
        } else {
          setFormError(`Server error: ${response.status}`);
        }
        setIsSubmitting(false);
        return;
      }

      console.log('API success response:', result);
      alert("Merchandiser created successfully!");
      
      // Navigate back to the salespeople page
      router.push("/dashboard/salespeople");
    } catch (error) {
      console.error("Exception during merchandiser creation:", error);
      let errorMessage = "An unexpected error occurred";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      setFormError(`Failed to create merchandiser: ${errorMessage}`);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" asChild>
            <a href="/dashboard/salespeople">
              <ArrowLeft className="h-4 w-4" />
            </a>
          </Button>
          <h1 className="text-3xl font-bold">Add New Merchandiser</h1>
        </div>
      </div>

      {formError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Basic Information</TabsTrigger>
            <TabsTrigger value="additional">Additional Details</TabsTrigger>
          </TabsList>
          
          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Enter the basic personal details of the new merchandiser.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name*</Label>
                    <Input id="fullName" name="fullName" placeholder="John Doe" required value={formData.fullName} onChange={handleChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email*</Label>
                    <Input id="email" name="email" type="email" placeholder="john.doe@example.com" required value={formData.email} onChange={handleChange} />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number*</Label>
                    <Input id="phone" name="phone" placeholder="+1 (555) 000-0000" required value={formData.phone} onChange={handleChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="region">Region*</Label>
                    <Select 
                      value={formData.region} 
                      onValueChange={(value) => handleSelectChange("region", value)}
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
                  <Textarea id="address" name="address" placeholder="123 Main St" required value={formData.address} onChange={handleChange} />
                </div>
                
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="city">City*</Label>
                    <Input id="city" name="city" placeholder="Anytown" required value={formData.city} onChange={handleChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State*</Label>
                    <Input id="state" name="state" placeholder="State" required value={formData.state} onChange={handleChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postalCode">Postal Code*</Label>
                    <Input id="postalCode" name="postalCode" placeholder="12345" required value={formData.postalCode} onChange={handleChange} />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Professional Information</CardTitle>
                <CardDescription>
                  Enter the professional background of the merchandiser.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="experience">Years of Experience</Label>
                    <Select 
                      value={formData.experience} 
                      onValueChange={(value) => handleSelectChange("experience", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select experience" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0-1">Less than 1 year</SelectItem>
                        <SelectItem value="1-3">1-3 years</SelectItem>
                        <SelectItem value="3-5">3-5 years</SelectItem>
                        <SelectItem value="5+">More than 5 years</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="education">Education</Label>
                    <Select 
                      value={formData.education} 
                      onValueChange={(value) => handleSelectChange("education", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select education" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high-school">High School</SelectItem>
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
            
            <div className="flex justify-between">
              <Button type="button" variant="outline" asChild>
                <a href="/dashboard/salespeople">
                  Cancel
                </a>
              </Button>
              <Button type="button" onClick={() => handleTabChange("additional")}>
                Next: Additional Details
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="additional" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Assignment Details</CardTitle>
                <CardDescription>
                  Enter the area assignment and transportation details.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="assignedArea">Assigned Area/Beat*</Label>
                  <Textarea 
                    id="assignedArea" 
                    name="assignedArea" 
                    placeholder="Describe the specific area or beat assigned to this merchandiser" 
                    required
                    value={formData.assignedArea}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Mode of Transport*</Label>
                  <RadioGroup name="transportMode" value={formData.transportMode} onValueChange={(value) => handleSelectChange("transportMode", value)}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="bike" id="bike" />
                      <Label htmlFor="bike">Two-wheeler</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="car" id="car" />
                      <Label htmlFor="car">Four-wheeler</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="public" id="public" />
                      <Label htmlFor="public">Public Transport</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="other" id="other" />
                      <Label htmlFor="other">Other</Label>
                    </div>
                  </RadioGroup>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Other Details</CardTitle>
                <CardDescription>
                  Bank details and emergency contact information.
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
                    onChange={handleChange}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  <Input 
                    id="emergencyContact" 
                    name="emergencyContact" 
                    placeholder="Name and phone number"
                    value={formData.emergencyContact}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea 
                    id="notes" 
                    name="notes" 
                    placeholder="Any additional information or special requirements"
                    value={formData.notes}
                    onChange={handleChange}
                  />
                </div>
              </CardContent>
            </Card>
            
            <div className="flex justify-between">
              <Button type="button" variant="outline" asChild>
                <a href="/dashboard/salespeople">
                  Cancel
                </a>
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Merchandiser
                  </>
                )}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </form>
    </div>
  );
} 