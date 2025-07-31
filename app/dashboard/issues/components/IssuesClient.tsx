"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { AlertCircle, Plus, RefreshCw, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface IssueReport {
  id: string;
  merchandiser_id: string;
  title: string;
  description: string;
  category?: string;
  priority: string;
  status: string;
  resolved_by?: string;
  resolved_at?: string;
  resolution_notes?: string;
  createdat?: string;
  updatedat?: string;
  attachments?: string;
  admin_id?: string;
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

  const fetchIssues = async () => {
    setLoading(true);
    try {
      console.log("Fetching issue reports...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Build query with admin_id filter
      let query = supabaseClient
        .from('issue_reports')
        .select(`
          *,
          profiles:merchandiser_id (id, fullname, email)
        `)
        .eq('admin_id', user.id)
        .order('createdat', { ascending: false });
      
      // Apply status filter if provided
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching issues:', error);
        setIssues([]);
        return;
      }
      
      console.log('Fetched issues:', data);
      setIssues(data || []);
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error), error);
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
    
    const query = searchQuery.toLowerCase();
    return (
      issue.title?.toLowerCase().includes(query) ||
      issue.description?.toLowerCase().includes(query) ||
      issue.category?.toLowerCase().includes(query) ||
      issue.profiles?.fullname?.toLowerCase().includes(query) ||
      issue.status?.toLowerCase().includes(query) ||
      issue.priority?.toLowerCase().includes(query)
    );
  });

  // Calculate metrics
  const openIssues = issues.filter(issue => issue.status === 'open').length;
  const inProgressIssues = issues.filter(issue => issue.status === 'in_progress').length;
  const resolvedIssues = issues.filter(issue => issue.status === 'resolved' || issue.status === 'closed').length;
  const highPriorityIssues = issues.filter(issue => issue.priority === 'high').length;
  const mediumPriorityIssues = issues.filter(issue => issue.priority === 'medium').length;
  const lowPriorityIssues = issues.filter(issue => issue.priority === 'low' || issue.priority === 'normal').length;

  // Get issue categories
  const issueCategories = Array.from(new Set(issues.filter(i => i.category).map(i => i.category)));

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    router.push(`/dashboard/issues?status=${value}`, { scroll: false });
  };
  
  // Handle issue status update
  const handleIssueAction = async (issueId: string, status: 'in_progress' | 'resolved' | 'closed') => {
    try {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      setProcessingIssue(issueId);
      
      const response = await fetch(`/api/issue-reports/update?id=${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status,
          resolved_by: status === 'resolved' ? user.id : undefined,
          resolution_notes: status === 'resolved' ? 'Resolved by admin' : 
                            status === 'closed' ? 'Closed by admin' : undefined
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to update issue status: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log(`Issue status updated to ${status}`, result);
      
      // Update local state
      setIssues(prev => 
        prev.map(issue => issue.id === issueId ? {...issue, status} : issue)
      );
      
      // Show a toast or some feedback
      alert(`Issue ${status} successfully`);
      
    } catch (error) {
      console.error(`Error updating issue status:`, error);
      alert(`Error updating issue status. Please try again.`);
    } finally {
      setProcessingIssue(null);
    }
  };

  const IssuesList = ({ issues }: { issues: IssueReport[] }) => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      );
    }
    
    if (issues.length === 0) {
      return (
        <div className="border rounded-md p-4">
          <p className="text-muted-foreground text-center py-8">
            No issues found
          </p>
        </div>
      );
    }
    
    return (
      <div className="border rounded-lg overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-medium">Title</TableHead>
              <TableHead className="font-medium">Merchandiser</TableHead>
              <TableHead className="font-medium">Priority</TableHead>
              <TableHead className="font-medium">Status</TableHead>
              <TableHead className="font-medium">Date</TableHead>
              <TableHead className="font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {issues.map((issue) => (
              <TableRow key={issue.id} className="hover:bg-muted/30">
                <TableCell>
                  <div className="font-medium">
                    {issue.title}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {issue.category || 'Uncategorized'}
                  </div>
                </TableCell>
                <TableCell>
                  {issue.profiles?.fullname || 'Unknown'}
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    issue.priority === 'high' 
                      ? 'bg-red-100 text-red-800' 
                      : issue.priority === 'medium' 
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {issue.priority === 'normal' ? 'low' : issue.priority}
                  </div>
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    issue.status === 'resolved' 
                      ? 'bg-green-100 text-green-800' 
                      : issue.status === 'in_progress' 
                      ? 'bg-blue-100 text-blue-800'
                      : issue.status === 'closed'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {issue.status}
                  </div>
                </TableCell>
                <TableCell>{formatDate(issue.createdat)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {issue.status === 'open' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() => handleIssueAction(issue.id, 'closed')}
                          disabled={processingIssue === issue.id}
                        >
                          {processingIssue === issue.id ? 'Processing...' : 'Close'}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-8"
                          onClick={() => handleIssueAction(issue.id, 'in_progress')}
                          disabled={processingIssue === issue.id}
                        >
                          {processingIssue === issue.id ? 'Processing...' : 'Start'}
                        </Button>
                      </>
                    )}
                    {issue.status === 'in_progress' && (
                      <Button
                        size="sm"
                        className="h-8"
                        onClick={() => handleIssueAction(issue.id, 'resolved')}
                        disabled={processingIssue === issue.id}
                      >
                        {processingIssue === issue.id ? 'Processing...' : 'Resolve'}
                      </Button>
                    )}
                    {(issue.status === 'resolved' || issue.status === 'closed') && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8"
                        disabled={true}
                      >
                        View Details
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Issue Management</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchIssues}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline">
            <AlertCircle className="h-4 w-4 mr-2" />
            View All Issues
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Open Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openIssues}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressIssues}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resolvedIssues}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">High Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{highPriorityIssues}</div>
          </CardContent>
        </Card>
      </div>
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search issues..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="text-sm text-gray-500 whitespace-nowrap">
          {filteredIssues.length} issue{filteredIssues.length !== 1 ? 's' : ''} found
        </div>
      </div>
      
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid grid-cols-4 max-w-md">
          <TabsTrigger value="all" onClick={() => handleTabChange('all')}>All Issues</TabsTrigger>
          <TabsTrigger value="open" onClick={() => handleTabChange('open')}>Open</TabsTrigger>
                      <TabsTrigger value="in_progress" onClick={() => handleTabChange('in_progress')}>In Progress</TabsTrigger>
          <TabsTrigger value="resolved" onClick={() => handleTabChange('resolved')}>Resolved</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>All Issues</CardTitle>
              <CardDescription>View all reported issues from your team</CardDescription>
            </CardHeader>
            <CardContent>
              <IssuesList issues={filteredIssues} />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="open" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Open Issues</CardTitle>
              <CardDescription>Issues that need attention</CardDescription>
            </CardHeader>
            <CardContent>
              <IssuesList 
                issues={filteredIssues.filter(i => i.status === 'open')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="in_progress" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>In Progress Issues</CardTitle>
              <CardDescription>Issues that are being addressed</CardDescription>
            </CardHeader>
            <CardContent>
              <IssuesList 
                issues={filteredIssues.filter(i => i.status === 'in_progress')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="resolved" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Resolved Issues</CardTitle>
              <CardDescription>Issues that have been resolved</CardDescription>
            </CardHeader>
            <CardContent>
              <IssuesList 
                issues={filteredIssues.filter(i => i.status === 'resolved' || i.status === 'closed')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Issue Categories</CardTitle>
            <CardDescription>Common issue types reported by merchandisers</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : issueCategories.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {issueCategories.map(category => (
                  <div key={category} className="p-4 border rounded-md">
                    <div className="font-medium">{category}</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {issues.filter(i => i.category === category).length} issues
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border rounded-md p-4">
                <p className="text-muted-foreground text-center py-8">No issue categories defined</p>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Issues by priority level</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <Badge className="bg-red-500 text-white mr-2">High</Badge>
                    <span className="text-sm">High Priority</span>
                  </div>
                  <span className="font-medium">{highPriorityIssues}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <Badge className="bg-yellow-500 text-white mr-2">Medium</Badge>
                    <span className="text-sm">Medium Priority</span>
                  </div>
                  <span className="font-medium">{mediumPriorityIssues}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <Badge className="bg-green-500 text-white mr-2">Low</Badge>
                    <span className="text-sm">Low Priority</span>
                  </div>
                  <span className="font-medium">{lowPriorityIssues}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 