"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  LineChart, 
  TrendingUp, 
  Users, 
  Download,
  Filter
} from "lucide-react";

interface AnalyticsData {
  salesAnalysis: any[];
  marketTrends: any[];
  consumerInsights: any[];
}

export default function AnalyticsClient() {
  const [data, setData] = useState<AnalyticsData>({
    salesAnalysis: [],
    marketTrends: [],
    consumerInsights: []
  });
  const [loading, setLoading] = useState<{[key: string]: boolean}>({
    salesAnalysis: false,
    marketTrends: false,
    consumerInsights: false
  });
  const [error, setError] = useState<{[key: string]: string | null}>({
    salesAnalysis: null,
    marketTrends: null,
    consumerInsights: null
  });

  const fetchSalesAnalysis = async () => {
    try {
      setLoading(prev => ({ ...prev, salesAnalysis: true }));
      setError(prev => ({ ...prev, salesAnalysis: null }));
      
      // Get current user ID for filtering
      const userResponse = await fetch('/api/auth/session');
      const userData = await userResponse.json();
      const userId = userData?.user?.id;
      
      const response = await fetch(`/api/analytics/sales-analysis${userId ? `?admin_id=${userId}` : ''}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch sales analysis: ${response.statusText}`);
      }
      
      const result = await response.json();
      setData(prev => ({ ...prev, salesAnalysis: result.data || [] }));
    } catch (err) {
      console.error('Error fetching sales analysis:', err);
      setError(prev => ({ ...prev, salesAnalysis: err instanceof Error ? err.message : 'Failed to fetch data' }));
    } finally {
      setLoading(prev => ({ ...prev, salesAnalysis: false }));
    }
  };

  const fetchMarketTrends = async () => {
    try {
      setLoading(prev => ({ ...prev, marketTrends: true }));
      setError(prev => ({ ...prev, marketTrends: null }));
      
      // Get current user ID for filtering
      const userResponse = await fetch('/api/auth/session');
      const userData = await userResponse.json();
      const userId = userData?.user?.id;
      
      const response = await fetch(`/api/analytics/market-trends${userId ? `?admin_id=${userId}` : ''}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch market trends: ${response.statusText}`);
      }
      
      const result = await response.json();
      setData(prev => ({ ...prev, marketTrends: result.data || [] }));
    } catch (err) {
      console.error('Error fetching market trends:', err);
      setError(prev => ({ ...prev, marketTrends: err instanceof Error ? err.message : 'Failed to fetch data' }));
    } finally {
      setLoading(prev => ({ ...prev, marketTrends: false }));
    }
  };

  const fetchConsumerInsights = async () => {
    try {
      setLoading(prev => ({ ...prev, consumerInsights: true }));
      setError(prev => ({ ...prev, consumerInsights: null }));
      
      // Get current user ID for filtering
      const userResponse = await fetch('/api/auth/session');
      const userData = await userResponse.json();
      const userId = userData?.user?.id;
      
      const response = await fetch(`/api/analytics/consumer-insights${userId ? `?admin_id=${userId}` : ''}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch consumer insights: ${response.statusText}`);
      }
      
      const result = await response.json();
      setData(prev => ({ ...prev, consumerInsights: result.data || [] }));
    } catch (err) {
      console.error('Error fetching consumer insights:', err);
      setError(prev => ({ ...prev, consumerInsights: err instanceof Error ? err.message : 'Failed to fetch data' }));
    } finally {
      setLoading(prev => ({ ...prev, consumerInsights: false }));
    }
  };

  useEffect(() => {
    fetchSalesAnalysis();
    fetchMarketTrends();
    fetchConsumerInsights();
  }, []);

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
        
        <div className="flex gap-2">
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle className="text-sm font-medium">
                Total Analysis Reports
              </CardTitle>
              <CardDescription>
                All reports
              </CardDescription>
            </div>
            <LineChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.salesAnalysis.length}</div>
            <p className="text-xs text-muted-foreground">
              Reports from field team
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle className="text-sm font-medium">
                Market Trends
              </CardTitle>
              <CardDescription>
                Current market insights
              </CardDescription>
            </div>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.marketTrends.length}</div>
            <p className="text-xs text-muted-foreground">
              Market trends identified
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="space-y-1">
              <CardTitle className="text-sm font-medium">
                Consumer Insights
              </CardTitle>
              <CardDescription>
                Consumer behavior reports
              </CardDescription>
            </div>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.consumerInsights.length}</div>
            <p className="text-xs text-muted-foreground">
              Consumer feedback items
            </p>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="sales" className="w-full">
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="sales">Sales Analysis</TabsTrigger>
          <TabsTrigger value="market">Market Trends</TabsTrigger>
          <TabsTrigger value="consumer">Consumer Insights</TabsTrigger>
        </TabsList>
        
        <TabsContent value="sales" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Sales Performance Analysis</CardTitle>
              <CardDescription>
                Detailed analysis of sales performance and improvement suggestions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading.salesAnalysis ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p>Loading sales analysis data...</p>
                </div>
              ) : error.salesAnalysis ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-red-500">{error.salesAnalysis}</p>
                </div>
              ) : data.salesAnalysis.length > 0 ? (
                <div className="space-y-4">
                  {data.salesAnalysis.map(item => (
                    <div key={item.id} className="border rounded-md p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">Analysis by {item.merchandisers?.fullname || 'Unknown'}</h3>
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm mb-4">{item.analysis_note}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="text-sm font-medium mb-2">Top Performing Products</h4>
                          <p className="text-sm text-muted-foreground">{item.top_performing_products}</p>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium mb-2">Improvement Suggestions</h4>
                          <p className="text-sm text-muted-foreground">{item.improvement_suggestions}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-muted-foreground">No sales analysis data available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="market" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Market Trends</CardTitle>
              <CardDescription>
                Latest market trends and category analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading.marketTrends ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p>Loading market trends data...</p>
                </div>
              ) : error.marketTrends ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-red-500">{error.marketTrends}</p>
                </div>
              ) : data.marketTrends.length > 0 ? (
                <div className="space-y-4">
                  {data.marketTrends.map(item => (
                    <div key={item.id} className="border rounded-md p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">{item.title}</h3>
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full mb-2">
                        {item.category}
                      </div>
                      <p className="text-sm mb-2">{item.description}</p>
                      <p className="text-xs text-muted-foreground">
                        Source: {item.source || 'Not specified'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-muted-foreground">No market trend data available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="consumer" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Consumer Insights</CardTitle>
              <CardDescription>
                Consumer behavior and preference analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading.consumerInsights ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p>Loading consumer insights data...</p>
                </div>
              ) : error.consumerInsights ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-red-500">{error.consumerInsights}</p>
                </div>
              ) : data.consumerInsights.length > 0 ? (
                <div className="space-y-4">
                  {data.consumerInsights.map(item => (
                    <div key={item.id} className="border rounded-md p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">{item.title}</h3>
                        <span className="text-xs text-muted-foreground">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm mb-4">{item.description}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="text-sm font-medium mb-2">Action Items</h4>
                          <p className="text-sm text-muted-foreground">{item.action || 'No action specified'}</p>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium mb-2">Source</h4>
                          <p className="text-sm text-muted-foreground">{item.source || 'Not specified'}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-muted-foreground">No consumer insights data available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 