"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { format, isValid, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import PillNav from "@/components/PillNav";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  AlertTriangle, CheckCircle, Clock, RefreshCw, Search, 
  FileSpreadsheet, FileText, FileType
} from "lucide-react";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface IssueReport {
  id: string;
  merchandiser_id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  resolved_by?: string;
  resolved_at?: string;
  resolution_notes?: string;
  createdat: string;
  updatedat: string;
  attachments?: string[];
  admin_id: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
  };
}

export default function IssuesClient() {
  const [issues, setIssues] = useState<IssueReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [processingIssue, setProcessingIssue] = useState<string | null>(null);
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get('status');
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Try using service role key if available
  const supabaseServiceClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchIssues = async () => {
    setLoading(true);
    try {
      console.log("Fetching issue reports...");
      console.log("User ID:", user?.id);
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Get user role and profile ID for role-based filtering
      let userRole = 'admin'; // Default to admin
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
      
      // Build query based on user role
      let data = null;
      let error = null;
      
      if (userRole === 'admin') {
        // Admin sees all issues under their admin_id using API route
        console.log("Fetching as admin for user ID:", user.id);
        try {
          const response = await fetch(`/api/issue-reports?admin_id=${user.id}`);
          if (response.ok) {
            const result = await response.json();
            console.log("API response:", result);
            data = result.data;
            error = null;
          } else {
            console.error("API error:", response.status, response.statusText);
            error = { message: `API error: ${response.status}` };
            data = [];
          }
        } catch (apiError) {
          console.error("API fetch error:", apiError);
          error = apiError;
          data = [];
        }
      } else if (userRole === 'manager') {
        // Manager sees issues from their assigned merchandisers using API route
        console.log("Fetching as manager for user ID:", user.id);
        try {
          const response = await fetch(`/api/issue-reports?admin_id=${user.id}`);
          if (response.ok) {
            const result = await response.json();
            console.log("API response for manager:", result);
            data = result.data;
            error = null;
          } else {
            console.error("API error for manager:", response.status, response.statusText);
            error = { message: `API error: ${response.status}` };
            data = [];
          }
        } catch (apiError) {
          console.error("API fetch error for manager:", apiError);
          error = apiError;
          data = [];
        }
      } else {
        // Other roles cannot access issues
        data = [];
        error = null;
      }
      
      if (error) {
        console.error('Error fetching issue reports:', error);
        setIssues([]);
        return;
      }
      
      console.log('Fetched issue reports:', data);
      setIssues(data || []);
    } catch (error) {
      console.error('Error fetching issue reports:', error instanceof Error ? error.message : String(error), error);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when component mounts or when filters change
  useEffect(() => {
    if (user) {
      fetchIssues();
    }
  }, [user, statusFilter]);

  // Filter issues by search query
  const filteredIssues = issues.filter(issue => {
    if (!searchQuery) return true;
    
    const searchLower = searchQuery.toLowerCase();
    return (
      issue.title.toLowerCase().includes(searchLower) ||
      issue.description.toLowerCase().includes(searchLower) ||
      issue.category?.toLowerCase().includes(searchLower) ||
      issue.priority?.toLowerCase().includes(searchLower) ||
      issue.status?.toLowerCase().includes(searchLower) ||
      issue.profiles?.fullname?.toLowerCase().includes(searchLower) ||
      issue.profiles?.email?.toLowerCase().includes(searchLower)
    );
  });

  // Apply status filter
  const statusFilteredIssues = statusFilter && statusFilter !== 'all' 
    ? filteredIssues.filter(issue => issue.status === statusFilter)
    : filteredIssues;

  // Calculate summary statistics
  const summaryStats = {
    open: issues.filter(issue => issue.status === 'open').length,
    inProgress: issues.filter(issue => issue.status === 'in_progress').length,
    resolved: issues.filter(issue => issue.status === 'resolved').length,
    highPriority: issues.filter(issue => issue.priority === 'high').length,
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'low':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'text-red-600 bg-red-100';
      case 'in_progress':
        return 'text-yellow-600 bg-yellow-100';
      case 'resolved':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const handleStatusFilter = (status: string) => {
    const params = new URLSearchParams(searchParams);
    if (status === 'all') {
      params.delete('status');
    } else {
      params.set('status', status);
    }
    router.push(`/dashboard/issues?${params.toString()}`);
  };

  const handleExportPDF = async () => {
    const element = document.getElementById('issues-content');
    if (!element) return;

    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF();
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

    pdf.save(`issues-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleExportExcel = () => {
    const data = statusFilteredIssues.map(issue => ({
      'S.No': statusFilteredIssues.indexOf(issue) + 1,
      'Title': issue.title,
      'Description': issue.description,
      'Category': issue.category || 'N/A',
      'Priority': issue.priority || 'N/A',
      'Status': issue.status || 'N/A',
      'Merchandiser': issue.profiles?.fullname || 'N/A',
      'Email': issue.profiles?.email || 'N/A',
      'Created Date': issue.createdat ? format(parseISO(issue.createdat), 'dd/MM/yyyy') : 'N/A',
      'Updated Date': issue.updatedat ? format(parseISO(issue.updatedat), 'dd/MM/yyyy') : 'N/A',
      'Resolved Date': issue.resolved_at ? format(parseISO(issue.resolved_at), 'dd/MM/yyyy') : 'N/A',
      'Resolution Notes': issue.resolution_notes || 'N/A',
      'Attachments': issue.attachments?.length || 0
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Issues Report');
    XLSX.writeFile(wb, `issues-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleExportWord = () => {
    const content = `
      <h1>Issues Report</h1>
      <p>Generated on: ${new Date().toLocaleDateString()}</p>
      <table border="1" style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>
            <th>S.No</th>
            <th>Title</th>
            <th>Description</th>
            <th>Category</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Merchandiser</th>
            <th>Email</th>
            <th>Created Date</th>
            <th>Updated Date</th>
            <th>Resolved Date</th>
            <th>Resolution Notes</th>
            <th>Attachments</th>
          </tr>
        </thead>
        <tbody>
          ${statusFilteredIssues.map((issue, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${issue.title}</td>
              <td>${issue.description}</td>
              <td>${issue.category || 'N/A'}</td>
              <td>${issue.priority || 'N/A'}</td>
              <td>${issue.status || 'N/A'}</td>
              <td>${issue.profiles?.fullname || 'N/A'}</td>
              <td>${issue.profiles?.email || 'N/A'}</td>
              <td>${issue.createdat ? format(parseISO(issue.createdat), 'dd/MM/yyyy') : 'N/A'}</td>
              <td>${issue.updatedat ? format(parseISO(issue.updatedat), 'dd/MM/yyyy') : 'N/A'}</td>
              <td>${issue.resolved_at ? format(parseISO(issue.resolved_at), 'dd/MM/yyyy') : 'N/A'}</td>
              <td>${issue.resolution_notes || 'N/A'}</td>
              <td>${issue.attachments?.length || 0}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    const blob = new Blob([content], { type: 'application/msword' });
    saveAs(blob, `issues-report-${new Date().toISOString().split('T')[0]}.doc`);
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6 space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Issue Reports</h1>
          <div className="flex gap-2">
            <Button variant="outline" disabled>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" disabled>
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Excel
            </Button>
            <Button variant="outline" disabled>
              <FileText className="h-4 w-4 mr-2" />
              PDF
            </Button>
            <Button variant="outline" disabled>
              <FileType className="h-4 w-4 mr-2" />
              Word
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Loading...</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Loading Issues...</CardTitle>
            <CardDescription>Please wait while we fetch the data...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Loading issue reports...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-8" id="issues-content">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Issue Reports</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchIssues}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleExportExcel}>
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Excel
          </Button>
          <Button variant="outline" onClick={handleExportPDF}>
            <FileText className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button variant="outline" onClick={handleExportWord}>
            <FileType className="h-4 w-4 mr-2" />
            Word
          </Button>
        </div>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Issues</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.open}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.inProgress}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.resolved}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">High Priority</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.highPriority}</div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>
      
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search issues..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="flex items-center justify-end">
          <PillNav
            items={[
              {
                label: "All Issues",
                href: "#all",
                ariaLabel: "View all issues"
              },
              {
                label: "Open",
                href: "#open",
                ariaLabel: "View open issues"
              },
              {
                label: "In Progress",
                href: "#in_progress",
                ariaLabel: "View in progress issues"
              },
              {
                label: "Resolved",
                href: "#resolved",
                ariaLabel: "View resolved issues"
              }
            ]}
            activeHref={`#${statusFilter || 'all'}`}
            className="relative"
            onItemClick={(href) => {
              const tab = href.replace('#', '');
              handleStatusFilter(tab);
            }}
          />
        </div>
      </div>
      
      {/* Issues Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {statusFilter && statusFilter !== 'all' 
              ? `${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1).replace('_', ' ')} Issues`
              : 'All Issues'
            }
          </CardTitle>
          <CardDescription>
            View all reported issues from your team
          </CardDescription>
        </CardHeader>
        <CardContent>
          {statusFilteredIssues.length === 0 ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No issues found</h3>
              <p className="text-gray-500">
                {searchQuery 
                  ? 'No issues match your search criteria.' 
                  : 'No issues have been reported yet.'
                }
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S.No</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Merchandiser</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Created Date</TableHead>
                    <TableHead>Updated Date</TableHead>
                    <TableHead>Resolved Date</TableHead>
                    <TableHead>Resolution Notes</TableHead>
                    <TableHead>Attachments</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statusFilteredIssues.map((issue, index) => (
                    <TableRow key={issue.id}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell className="font-medium">{issue.title}</TableCell>
                      <TableCell className="max-w-xs truncate">{issue.description}</TableCell>
                      <TableCell>{issue.category || 'N/A'}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(issue.priority || 'normal')}`}>
                          {issue.priority || 'Normal'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(issue.status || 'open')}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(issue.status || 'open')}`}>
                            {issue.status || 'Open'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{issue.profiles?.fullname || 'N/A'}</TableCell>
                      <TableCell>{issue.profiles?.email || 'N/A'}</TableCell>
                      <TableCell>
                        {issue.createdat ? format(parseISO(issue.createdat), 'dd/MM/yyyy') : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {issue.updatedat ? format(parseISO(issue.updatedat), 'dd/MM/yyyy') : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {issue.resolved_at ? format(parseISO(issue.resolved_at), 'dd/MM/yyyy') : 'N/A'}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{issue.resolution_notes || 'N/A'}</TableCell>
                      <TableCell>
                        {issue.attachments?.length || 0} file(s)
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          
          <div className="mt-4 text-sm text-gray-500">
            Showing {statusFilteredIssues.length} of {issues.length} issues
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
