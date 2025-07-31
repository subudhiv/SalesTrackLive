"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ApiCheckPage() {
  const [apiStatus, setApiStatus] = useState<string>("Not tested");
  const [apiResponse, setApiResponse] = useState<string>("");
  
  const testApi = async () => {
    try {
      setApiStatus("Testing...");
      
      const response = await fetch('/api/test');
      
      if (!response.ok) {
        const text = await response.text();
        setApiStatus("Error");
        setApiResponse(`Status: ${response.status} ${response.statusText}\n\n${text}`);
        return;
      }
      
      const data = await response.json();
      setApiStatus("Success");
      setApiResponse(JSON.stringify(data, null, 2));
    } catch (error) {
      setApiStatus("Error");
      setApiResponse(error instanceof Error ? error.message : String(error));
    }
  };
  
  const testMerchandiserApi = async () => {
    try {
      setApiStatus("Testing merchandiser API...");
      
      // Generate a test UUID using a simple method
      const generateTestUuid = () => {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
          const r = Math.random() * 16 | 0;
          const v = c === 'x' ? r : (r & 0x3 | 0x8);
          return v.toString(16);
        });
      };
      
      const testData = {
        id: generateTestUuid(), // Add a UUID
        fullName: "Test User",
        email: `test${Date.now()}@example.com`,
        phone: "1234567890",
        region: "north",
        address: "123 Test St",
        city: "Test City",
        state: "Test State",
        postalCode: "12345",
        assignedArea: "Test Area",
        transportMode: "bike"
      };
      
      console.log('Sending test data:', testData);
      
      const response = await fetch('/api/merchandiser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testData),
      });
      
      console.log('Status code:', response.status);
      console.log('Status text:', response.statusText);
      console.log('Headers:', Object.fromEntries([...response.headers]));
      
      const text = await response.text();
      console.log('Raw response:', text);
      
      try {
        // Try to parse as JSON
        const json = JSON.parse(text);
        setApiResponse(JSON.stringify(json, null, 2));
      } catch (e) {
        // If not JSON, just show the text
        setApiResponse(text);
      }
      
      setApiStatus(response.ok ? "Success" : `Error (${response.status})`);
    } catch (error) {
      console.error('Fetch error:', error);
      setApiStatus("Error");
      setApiResponse(error instanceof Error ? error.message : String(error));
    }
  };
  
  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold mb-6">API Test Page</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Test Basic API</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testApi}>Test API</Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Test Merchandiser API</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testMerchandiserApi}>Test Merchandiser API</Button>
          </CardContent>
        </Card>
      </div>
      
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>API Response ({apiStatus})</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96">
            {apiResponse || "No response yet"}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
} 