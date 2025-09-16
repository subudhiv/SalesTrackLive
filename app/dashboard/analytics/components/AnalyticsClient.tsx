"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  LineChart, 
  TrendingUp, 
  Users, 
  Download,
  FileText,
  FileSpreadsheet,
  FileType
} from "lucide-react";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { createBrowserClient } from '@supabase/ssr';
import { useAuth } from '@/app/context/auth-context';

interface AnalyticsData {
  salesAnalysis: any[];
  marketTrends: any[];
  consumerInsights: any[];
  competitorInsights: any[];
}

export default function AnalyticsClient() {
  const { user } = useAuth();
  const [data, setData] = useState<AnalyticsData>({
    salesAnalysis: [],
    marketTrends: [],
    consumerInsights: [],
    competitorInsights: []
  });
  const [loading, setLoading] = useState<{[key: string]: boolean}>({
    salesAnalysis: false,
    marketTrends: false,
    consumerInsights: false,
    competitorInsights: false
  });
  const [error, setError] = useState<{[key: string]: string | null}>({
    salesAnalysis: null,
    marketTrends: null,
    consumerInsights: null,
    competitorInsights: null
  });
  const [merchandiserFilter, setMerchandiserFilter] = useState<string>("all");
  const [managerFilter, setManagerFilter] = useState<string>("all");
  const [merchandisers, setMerchandisers] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);

  // Create Supabase client
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Function to fetch merchandisers and managers for filters
  const fetchFilters = async () => {
    try {
      if (!user?.id) return;
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin';
      let userProfileId = null;
      
      try {
        const profileResponse = await fetch(`/api/profiles/${user.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          userRole = profileData.role || 'admin';
          userProfileId = profileData.id;
        }
      } catch (error) {
        console.error("Error getting user profile:", error);
      }
      
      if (userRole === 'admin') {
        // Admin sees all merchandisers and managers under their admin_id
        const [merchandisersResult, managersResult] = await Promise.all([
          supabaseClient
            .from('profiles')
            .select('id, fullname, email')
            .eq('role', 'merchandiser')
            .eq('admin_id', user.id)
            .order('fullname'),
          supabaseClient
            .from('profiles')
            .select('id, fullname, email')
            .eq('role', 'manager')
            .eq('admin_id', user.id)
            .order('fullname')
        ]);
        
        setMerchandisers(merchandisersResult.data || []);
        setManagers(managersResult.data || []);
      } else if (userRole === 'manager') {
        // Manager sees only their assigned merchandisers and themselves
        const teamResponse = await fetch(`/api/manager/team/${user.id}`);
        if (teamResponse.ok) {
          const teamData = await teamResponse.json();
          if (teamData.data && teamData.data.length > 0) {
            setMerchandisers(teamData.data);
            setManagers([{ id: user.id, fullname: 'My Team', email: '' }]);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching filters:', error);
    }
  };

  // Fetch filters when component mounts
  useEffect(() => {
    if (user) {
      fetchFilters();
    }
  }, [user]);

  // Fetch data when filters change
  useEffect(() => {
    if (user) {
      fetchSalesAnalysis();
      fetchMarketTrends();
      fetchConsumerInsights();
      fetchCompetitorInsights();
    }
  }, [merchandiserFilter, managerFilter, user]);

  const fetchSalesAnalysis = async () => {
    try {
      setLoading(prev => ({ ...prev, salesAnalysis: true }));
      setError(prev => ({ ...prev, salesAnalysis: null }));
      
      // Build query parameters for filters
      const params = new URLSearchParams();
      if (merchandiserFilter !== 'all') params.append('merchandiser', merchandiserFilter);
      if (managerFilter !== 'all') params.append('manager', managerFilter);
      if (user?.id) params.append('admin_id', user.id);
      
      const url = `/api/analytics/sales-analysis?${params.toString()}`;
      
      const response = await fetch(url);
      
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
      
      // Build query parameters for filters
      const params = new URLSearchParams();
      if (merchandiserFilter !== 'all') params.append('merchandiser', merchandiserFilter);
      if (managerFilter !== 'all') params.append('manager', managerFilter);
      if (user?.id) params.append('admin_id', user.id);
      
      const url = `/api/analytics/market-trends?${params.toString()}`;
      
      const response = await fetch(url);
      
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
      
      // Build query parameters for filters
      const params = new URLSearchParams();
      if (merchandiserFilter !== 'all') params.append('merchandiser', merchandiserFilter);
      if (managerFilter !== 'all') params.append('manager', managerFilter);
      if (user?.id) params.append('admin_id', user.id);
      
      const url = `/api/analytics/consumer-insights?${params.toString()}`;
      
      const response = await fetch(url);
      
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

  const fetchCompetitorInsights = async () => {
    try {
      setLoading(prev => ({ ...prev, competitorInsights: true }));
      setError(prev => ({ ...prev, competitorInsights: null }));
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin';
      let userProfileId = null;
      
      try {
        const profileResponse = await fetch(`/api/profiles/${user?.id}`);
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          userRole = profileData.role || 'admin';
          userProfileId = profileData.id;
        }
      } catch (error) {
        console.error("Error getting user profile:", error);
      }
      
      let competitorInsightsData: any[] = [];
      
      if (userRole === 'admin') {
        // Admin sees all competitor insights under their admin_id
        const { data, error } = await supabaseClient
          .from('competitor_insights')
          .select('*')
          .eq('admin_id', user?.id)
          .order('createdat', { ascending: false });
        
        if (error) {
          console.error('Error fetching competitor insights:', error);
          setError(prev => ({ ...prev, competitorInsights: 'Failed to fetch competitor insights' }));
        } else {
          competitorInsightsData = data || [];
        }
      } else if (userRole === 'manager' && userProfileId) {
        // Manager sees competitor insights for their managed merchandisers
        const { data: managedMerchandisers } = await supabaseClient
          .from('manager_managed_merchandisers')
          .select('merchandiser_id')
          .eq('manager_id', userProfileId);
        
        if (managedMerchandisers && managedMerchandisers.length > 0) {
          const merchandiserIds = managedMerchandisers.map(m => m.merchandiser_id);
          
          // Get visits for managed merchandisers
          const { data: visitsData } = await supabaseClient
            .from('visits')
            .select('id, merchandiserid')
            .in('merchandiserid', merchandiserIds);
          
          if (visitsData && visitsData.length > 0) {
            const visitIds = visitsData.map(v => v.id);
            
            const { data, error } = await supabaseClient
              .from('competitor_insights')
              .select('*')
              .in('visit_id', visitIds)
              .order('createdat', { ascending: false });
            
            if (error) {
              console.error('Error fetching competitor insights for manager:', error);
            } else {
              competitorInsightsData = data || [];
            }
          }
        }
      } else if (userRole === 'merchandiser' && userProfileId) {
        // Merchandiser sees only their own competitor insights
        const { data: visitsData } = await supabaseClient
          .from('visits')
          .select('id, merchandiserid')
          .eq('merchandiserid', userProfileId);
        
        if (visitsData && visitsData.length > 0) {
          const visitIds = visitsData.map(v => v.id);
          
          const { data, error } = await supabaseClient
            .from('competitor_insights')
            .select('*')
            .in('visit_id', visitIds)
            .order('createdat', { ascending: false });
          
          if (error) {
            console.error('Error fetching competitor insights for merchandiser:', error);
          } else {
            competitorInsightsData = data || [];
          }
        }
      }
      
      setData(prev => ({ ...prev, competitorInsights: competitorInsightsData }));
    } catch (err) {
      console.error('Error fetching competitor insights:', err);
      setError(prev => ({ ...prev, competitorInsights: err instanceof Error ? err.message : 'Failed to fetch data' }));
    } finally {
      setLoading(prev => ({ ...prev, competitorInsights: false }));
    }
  };

  // Export functions
  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    // Sales Analysis Sheet
    if (data.salesAnalysis.length > 0) {
      const salesData = data.salesAnalysis.map(item => ({
        'Merchandiser': item.merchandisers?.fullname || 'Unknown',
        'Date': new Date(item.timestamp).toLocaleDateString(),
        'Analysis Note': item.analysis_note,
        'Top Performing Products': item.top_performing_products,
        'Improvement Suggestions': item.improvement_suggestions
      }));
      const salesSheet = XLSX.utils.json_to_sheet(salesData);
      XLSX.utils.book_append_sheet(workbook, salesSheet, 'Sales Analysis');
    }
    
    // Market Trends Sheet
    if (data.marketTrends.length > 0) {
      const trendsData = data.marketTrends.map(item => ({
        'Title': item.title,
        'Category': item.category,
        'Description': item.description,
        'Source': item.source || 'Not specified',
        'Date': new Date(item.timestamp).toLocaleDateString()
      }));
      const trendsSheet = XLSX.utils.json_to_sheet(trendsData);
      XLSX.utils.book_append_sheet(workbook, trendsSheet, 'Market Trends');
    }
    
    // Consumer Insights Sheet
    if (data.consumerInsights.length > 0) {
      const insightsData = data.consumerInsights.map(item => ({
        'Title': item.title,
        'Description': item.description,
        'Action Items': item.action || 'No action specified',
        'Source': item.source || 'Not specified',
        'Date': new Date(item.timestamp).toLocaleDateString()
      }));
      const insightsSheet = XLSX.utils.json_to_sheet(insightsData);
      XLSX.utils.book_append_sheet(workbook, insightsSheet, 'Consumer Insights');
    }
    
    // Summary Sheet
    const summaryData = [
      { 'Metric': 'Total Sales Analysis Reports', 'Count': data.salesAnalysis.length },
      { 'Metric': 'Total Market Trends', 'Count': data.marketTrends.length },
      { 'Metric': 'Total Consumer Insights', 'Count': data.consumerInsights.length }
    ];
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(dataBlob, `analytics-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToPDF = async () => {
    const element = document.getElementById('analytics-content');
    if (!element) return;
    
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgWidth = 210;
    const pageHeight = 295;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;
    
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
    
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }
    
    pdf.save(`analytics-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToWord = () => {
    let content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Analytics Report</title>
      </head>
      <body>
        <h1>Analytics Dashboard Report</h1>
        <p>Generated on: ${new Date().toLocaleDateString()}</p>
        
        <h2>Summary</h2>
        <ul>
          <li>Total Sales Analysis Reports: ${data.salesAnalysis.length}</li>
          <li>Total Market Trends: ${data.marketTrends.length}</li>
          <li>Total Consumer Insights: ${data.consumerInsights.length}</li>
        </ul>
    `;
    
    if (data.salesAnalysis.length > 0) {
      content += `<h2>Sales Analysis</h2>`;
      data.salesAnalysis.forEach(item => {
        content += `
          <h3>Analysis by ${item.merchandisers?.fullname || 'Unknown'}</h3>
          <p><strong>Date:</strong> ${new Date(item.timestamp).toLocaleDateString()}</p>
          <p><strong>Analysis Note:</strong> ${item.analysis_note}</p>
          <p><strong>Top Performing Products:</strong> ${item.top_performing_products}</p>
          <p><strong>Improvement Suggestions:</strong> ${item.improvement_suggestions}</p>
          <hr>
        `;
      });
    }
    
    if (data.marketTrends.length > 0) {
      content += `<h2>Market Trends</h2>`;
      data.marketTrends.forEach(item => {
        content += `
          <h3>${item.title}</h3>
          <p><strong>Category:</strong> ${item.category}</p>
          <p><strong>Description:</strong> ${item.description}</p>
          <p><strong>Source:</strong> ${item.source || 'Not specified'}</p>
          <p><strong>Date:</strong> ${new Date(item.timestamp).toLocaleDateString()}</p>
          <hr>
        `;
      });
    }
    
    if (data.consumerInsights.length > 0) {
      content += `<h2>Consumer Insights</h2>`;
      data.consumerInsights.forEach(item => {
        content += `
          <h3>${item.title}</h3>
          <p><strong>Description:</strong> ${item.description}</p>
          <p><strong>Action Items:</strong> ${item.action || 'No action specified'}</p>
          <p><strong>Source:</strong> ${item.source || 'Not specified'}</p>
          <p><strong>Date:</strong> ${new Date(item.timestamp).toLocaleDateString()}</p>
          <hr>
        `;
      });
    }
    
    content += `</body></html>`;
    
    const blob = new Blob([content], { type: 'application/msword' });
    saveAs(blob, `analytics-report-${new Date().toISOString().split('T')[0]}.doc`);
  };

  // Remove duplicate useEffect - data fetching is already handled above

  return (
    <div className="container mx-auto py-6 space-y-8" id="analytics-content">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToExcel}>
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Excel
          </Button>
          <Button variant="outline" onClick={exportToPDF}>
            <FileText className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button variant="outline" onClick={exportToWord}>
            <FileType className="h-4 w-4 mr-2" />
            Word
          </Button>
        </div>
      </div>
      
      {/* Filter Controls */}
      <div className="flex items-center gap-4 p-4 bg-background rounded-lg border">
        <div className="flex items-center gap-4">
          {/* Merchandiser Filter */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Merchandiser:</label>
            <select
              value={merchandiserFilter}
              onChange={(e) => setMerchandiserFilter(e.target.value)}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Merchandisers ({merchandisers.length})</option>
              {merchandisers.map((merchandiser) => (
                <option key={merchandiser.id} value={merchandiser.id}>
                  {merchandiser.fullname}
                </option>
              ))}
            </select>
          </div>
          
          {/* Manager Filter */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Manager:</label>
            <select
              value={managerFilter}
              onChange={(e) => setManagerFilter(e.target.value)}
              className="px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Managers ({managers.length})</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.fullname}
                </option>
              ))}
            </select>
          </div>
          
          {/* Clear Filters Button */}
          {(merchandiserFilter !== 'all' || managerFilter !== 'all') && (
            <Button 
              variant="outline" 
              onClick={() => {
                setMerchandiserFilter('all');
                setManagerFilter('all');
              }}
              className="text-destructive hover:text-destructive"
            >
              Clear Filters
            </Button>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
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
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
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
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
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
        </MagicCard>
      </div>
      

      {/* Filter Summary */}
      {(merchandiserFilter !== 'all' || managerFilter !== 'all') && (
        <div className="p-3 bg-muted/30 border border-border rounded-lg">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">Active Filters:</span>
            {merchandiserFilter !== 'all' && (
              <span className="px-2 py-1 bg-muted rounded">
                Merchandiser: {merchandisers.find(m => m.id === merchandiserFilter)?.fullname || 'Unknown'}
              </span>
            )}
            {managerFilter !== 'all' && (
              <span className="px-2 py-1 bg-muted rounded">
                Manager: {managers.find(m => m.id === managerFilter)?.fullname || 'Unknown'}
              </span>
            )}
          </div>
        </div>
      )}
      
      <Tabs defaultValue="sales" className="w-full">
        <TabsList className="inline-flex h-12 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground w-full max-w-4xl">
          <TabsTrigger 
            value="sales" 
            className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-6 py-2 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm hover:bg-background/50"
          >
            Sales Analysis
          </TabsTrigger>
          <TabsTrigger 
            value="market" 
            className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-6 py-2 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm hover:bg-background/50"
          >
            Market Trends
          </TabsTrigger>
          <TabsTrigger 
            value="consumer" 
            className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-6 py-2 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm hover:bg-background/50"
          >
            Consumer Insights
          </TabsTrigger>
          <TabsTrigger 
            value="competitor" 
            className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-6 py-2 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm hover:bg-background/50"
          >
            Competitor Insights
          </TabsTrigger>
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
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="font-medium">S.No</TableHead>
                        <TableHead className="font-medium">Merchandiser</TableHead>
                        <TableHead className="font-medium">Date</TableHead>
                        <TableHead className="font-medium">Analysis Note</TableHead>
                        <TableHead className="font-medium">Top Products</TableHead>
                        <TableHead className="font-medium">Improvements</TableHead>
                        <TableHead className="font-medium">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.salesAnalysis.map((item, index) => (
                        <TableRow key={item.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-center">{index + 1}</TableCell>
                          <TableCell className="font-medium">
                            {item.merchandisers?.fullname || 'Unknown'}
                          </TableCell>
                          <TableCell>
                            {new Date(item.timestamp).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.analysis_note?.length > 100 
                                ? `${item.analysis_note.substring(0, 100)}...` 
                                : item.analysis_note || 'No analysis provided'
                              }
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.top_performing_products?.length > 50 
                                ? `${item.top_performing_products.substring(0, 50)}...` 
                                : item.top_performing_products || 'No data'
                              }
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.improvement_suggestions?.length > 50 
                                ? `${item.improvement_suggestions.substring(0, 50)}...` 
                                : item.improvement_suggestions || 'No suggestions'
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                              Completed
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="font-medium">S.No</TableHead>
                        <TableHead className="font-medium">Title</TableHead>
                        <TableHead className="font-medium">Category</TableHead>
                        <TableHead className="font-medium">Description</TableHead>
                        <TableHead className="font-medium">Source</TableHead>
                        <TableHead className="font-medium">Date</TableHead>
                        <TableHead className="font-medium">Priority</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.marketTrends.map((item, index) => (
                        <TableRow key={item.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-center">{index + 1}</TableCell>
                          <TableCell className="font-medium">
                            {item.title || 'Untitled Trend'}
                          </TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                              {item.category || 'Uncategorized'}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.description?.length > 100 
                                ? `${item.description.substring(0, 100)}...` 
                                : item.description || 'No description provided'
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {item.source || 'Not specified'}
                            </div>
                          </TableCell>
                          <TableCell>
                            {new Date(item.timestamp).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                              Medium
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="font-medium">S.No</TableHead>
                        <TableHead className="font-medium">Title</TableHead>
                        <TableHead className="font-medium">Description</TableHead>
                        <TableHead className="font-medium">Action Items</TableHead>
                        <TableHead className="font-medium">Source</TableHead>
                        <TableHead className="font-medium">Date</TableHead>
                        <TableHead className="font-medium">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.consumerInsights.map((item, index) => (
                        <TableRow key={item.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-center">{index + 1}</TableCell>
                          <TableCell className="font-medium">
                            {item.title || 'Untitled Insight'}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.description?.length > 100 
                                ? `${item.description.substring(0, 100)}...` 
                                : item.description || 'No description provided'
                              }
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.action?.length > 50 
                                ? `${item.action.substring(0, 50)}...` 
                                : item.action || 'No action specified'
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {item.source || 'Not specified'}
                            </div>
                          </TableCell>
                          <TableCell>
                            {new Date(item.timestamp).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                              Active
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-muted-foreground">No consumer insights data available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="competitor" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Competitor Insights</CardTitle>
              <CardDescription>
                Competitive analysis and market intelligence
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading.competitorInsights ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p>Loading competitor insights data...</p>
                </div>
              ) : error.competitorInsights ? (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-red-500">{error.competitorInsights}</p>
                </div>
              ) : data.competitorInsights.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="font-medium">S.No</TableHead>
                        <TableHead className="font-medium">Competitor</TableHead>
                        <TableHead className="font-medium">Product</TableHead>
                        <TableHead className="font-medium">Price</TableHead>
                        <TableHead className="font-medium">Promotion</TableHead>
                        <TableHead className="font-medium">Location</TableHead>
                        <TableHead className="font-medium">Type</TableHead>
                        <TableHead className="font-medium">Impact</TableHead>
                        <TableHead className="font-medium">Notes</TableHead>
                        <TableHead className="font-medium">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.competitorInsights.map((item, index) => (
                        <TableRow key={item.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-center">{index + 1}</TableCell>
                          <TableCell className="font-medium">
                            {item.competitor_name || 'Unknown Competitor'}
                          </TableCell>
                          <TableCell className="font-medium">
                            {item.product_name || 'Unknown Product'}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.price ? `₹${item.price}` : 'N/A'}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.promotion?.length > 30 
                                ? `${item.promotion.substring(0, 30)}...` 
                                : item.promotion || 'No promotion'
                              }
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.location?.length > 20 
                                ? `${item.location.substring(0, 20)}...` 
                                : item.location || 'N/A'
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              item.type === 'price' ? 'bg-blue-100 text-blue-800' :
                              item.type === 'promotion' ? 'bg-green-100 text-green-800' :
                              item.type === 'product' ? 'bg-purple-100 text-purple-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {item.type || 'Unknown'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              item.impact === 'high' ? 'bg-red-100 text-red-800' :
                              item.impact === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                              item.impact === 'low' ? 'bg-green-100 text-green-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {item.impact || 'Unknown'}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="text-sm">
                              {item.notes?.length > 50 
                                ? `${item.notes.substring(0, 50)}...` 
                                : item.notes || 'No notes'
                              }
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {item.createdat ? new Date(item.createdat).toLocaleDateString() : 'N/A'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="h-[300px] border rounded-md p-4 flex items-center justify-center">
                  <p className="text-muted-foreground">No competitor insights data available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 