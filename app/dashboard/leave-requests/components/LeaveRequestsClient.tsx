"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { format, isValid, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Calendar, Check, Clock, RefreshCw, Search, X, Filter } from "lucide-react";
import { Label } from "@/components/ui/label";

interface LeaveRequest {
  id: string;
  merchandiser_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
  };
}

export default function LeaveRequestsClient() {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [processingLeave, setProcessingLeave] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('status') || 'pending';
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchLeaveRequests = async () => {
    setLoading(true);
    try {
      console.log("Fetching leave requests...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Build query with admin_id filter
      const { data, error } = await supabaseClient
        .from('leave_requests')
        .select(`
          *,
          profiles:merchandiser_id (id, fullname, email)
        `)
        .eq('admin_id', user.id)
        .order('createdat', { ascending: false });
      
      if (error) {
        console.error('Error fetching leave requests:', error);
        setLeaveRequests([]);
        return;
      }
      
      console.log('Fetched leave requests:', data);
      setLeaveRequests(data || []);
    } catch (error) {
      console.error('Error fetching leave requests:', error instanceof Error ? error.message : String(error), error);
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    if (user) {
      fetchLeaveRequests();
    }
  }, [user]);

  // Filter leave requests by search query and date range
  const filteredLeaveRequests = leaveRequests.filter(leave => {
    // Search filter
    if (searchQuery) {
    const query = searchQuery.toLowerCase();
      const matchesSearch = (
      leave.profiles?.fullname?.toLowerCase().includes(query) ||
      leave.reason?.toLowerCase().includes(query) ||
      leave.status?.toLowerCase().includes(query)
    );
      if (!matchesSearch) return false;
    }
    
    // Date range filter
    if (startDate || endDate) {
      const leaveStartDate = new Date(leave.start_date);
      const leaveEndDate = new Date(leave.end_date);
      
      if (startDate) {
        const filterStartDate = new Date(startDate);
        if (leaveEndDate < filterStartDate) return false;
      }
      
      if (endDate) {
        const filterEndDate = new Date(endDate);
        if (leaveStartDate > filterEndDate) return false;
      }
    }
    
    return true;
  });

  // Calculate metrics
  const pendingCount = leaveRequests.filter(leave => leave.status === 'pending').length;
  const approvedCount = leaveRequests.filter(leave => leave.status === 'approved').length;
  const rejectedCount = leaveRequests.filter(leave => leave.status === 'rejected').length;
  
  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    
    try {
      const date = parseISO(dateString);
      if (!isValid(date)) return 'Invalid date';
      return format(date, 'MMM d, yyyy');
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    router.push(`/dashboard/leave-requests?status=${value}`, { scroll: false });
  };
  
  // Handle leave approval or rejection
  const handleLeaveAction = async (leaveId: string, status: 'approved' | 'rejected') => {
    try {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      setProcessingLeave(leaveId);
      
      const response = await fetch('/api/leave-approvals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          leave_request_id: leaveId,
          approver_id: user.id,
          status,
          comments: status === 'approved' ? 'Approved by admin' : 'Rejected by admin'
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to ${status} leave request: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log(`Leave request ${status} successfully`, result);
      
      // Update local state
      setLeaveRequests(prev => 
        prev.map(req => req.id === leaveId ? {...req, status} : req)
      );
      
      // Show a toast or some feedback
      alert(`Leave request ${status} successfully`);
      
    } catch (error) {
      console.error(`Error ${status}ing leave request:`, error);
      alert(`Error ${status}ing leave request. Please try again.`);
    } finally {
      setProcessingLeave(null);
    }
  };

  // Get filtered leave requests based on status
  const getFilteredByStatus = (status: string) => {
    return filteredLeaveRequests.filter(leave => 
      status === 'all' ? true : leave.status === status
    );
  };

  const LeaveRequestList = ({ requests }: { requests: LeaveRequest[] }) => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      );
    }
    
    if (requests.length === 0) {
      return (
        <div className="border rounded-md p-4">
          <p className="text-muted-foreground text-center py-8">
            No leave requests found
          </p>
        </div>
      );
    }
    
    return (
      <div className="border rounded-lg overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-medium">Merchandiser</TableHead>
              <TableHead className="font-medium">From</TableHead>
              <TableHead className="font-medium">To</TableHead>
              <TableHead className="font-medium">Reason</TableHead>
              <TableHead className="font-medium">Status</TableHead>
              <TableHead className="font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((leave) => (
              <TableRow key={leave.id} className="hover:bg-muted/30">
                <TableCell>
                  <div className="font-medium">
                    {leave.profiles?.fullname || 'Unknown'}
                  </div>
                </TableCell>
                <TableCell>{formatDate(leave.start_date)}</TableCell>
                <TableCell>{formatDate(leave.end_date)}</TableCell>
                <TableCell>
                  <div className="max-w-[200px] truncate">
                    {leave.reason}
                  </div>
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    leave.status === 'approved' 
                      ? 'bg-green-100 text-green-800' 
                      : leave.status === 'rejected' 
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {leave.status}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {leave.status === 'pending' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() => handleLeaveAction(leave.id, 'rejected')}
                          disabled={processingLeave === leave.id}
                        >
                          {processingLeave === leave.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-current"></div>
                          ) : (
                            <>
                              <X className="h-4 w-4 mr-1" />
                              Reject
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          className="h-8"
                          onClick={() => handleLeaveAction(leave.id, 'approved')}
                          disabled={processingLeave === leave.id}
                        >
                          {processingLeave === leave.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-current"></div>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-1" />
                              Approve
                            </>
                          )}
                        </Button>
                      </>
                    )}
                    {leave.status !== 'pending' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8"
                        onClick={() => alert(`Leave details: ${leave.reason}`)}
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
        <h1 className="text-3xl font-bold">Leave Requests</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchLeaveRequests}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className={activeTab === 'pending' ? 'ring-2 ring-primary ring-offset-2' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              <div className="text-2xl font-bold">{pendingCount}</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={activeTab === 'approved' ? 'ring-2 ring-primary ring-offset-2' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold">{approvedCount}</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={activeTab === 'rejected' ? 'ring-2 ring-primary ring-offset-2' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <X className="h-4 w-4 text-red-600" />
              <div className="text-2xl font-bold">{rejectedCount}</div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={activeTab === 'all' ? 'ring-2 ring-primary ring-offset-2' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">{leaveRequests.length}</div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <div className="flex flex-col md:flex-row gap-4 items-start">
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search leave requests..."
          className="pl-8"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Label htmlFor="start-date" className="text-sm font-medium">From:</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Label htmlFor="end-date" className="text-sm font-medium">To:</Label>
            <Input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40"
            />
          </div>
          
          {(startDate || endDate) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="h-8"
            >
              Clear Filters
            </Button>
          )}
        </div>
      </div>
      
      <Tabs value={activeTab} className="w-full">
        <TabsList className="grid grid-cols-4 max-w-md">
          <TabsTrigger value="pending" onClick={() => handleTabChange('pending')}>Pending</TabsTrigger>
          <TabsTrigger value="approved" onClick={() => handleTabChange('approved')}>Approved</TabsTrigger>
          <TabsTrigger value="rejected" onClick={() => handleTabChange('rejected')}>Rejected</TabsTrigger>
          <TabsTrigger value="all" onClick={() => handleTabChange('all')}>All Requests</TabsTrigger>
        </TabsList>
        
        <TabsContent value="pending" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Requests</CardTitle>
              <CardDescription>Leave requests waiting for your approval</CardDescription>
            </CardHeader>
            <CardContent>
              <LeaveRequestList 
                requests={getFilteredByStatus('pending')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="approved" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Approved Requests</CardTitle>
              <CardDescription>Leave requests you've already approved</CardDescription>
            </CardHeader>
            <CardContent>
              <LeaveRequestList 
                requests={getFilteredByStatus('approved')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="rejected" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Rejected Requests</CardTitle>
              <CardDescription>Leave requests you've declined</CardDescription>
            </CardHeader>
            <CardContent>
              <LeaveRequestList 
                requests={getFilteredByStatus('rejected')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="all" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>All Leave Requests</CardTitle>
              <CardDescription>View all leave requests from your team</CardDescription>
            </CardHeader>
            <CardContent>
              <LeaveRequestList 
                requests={filteredLeaveRequests} 
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 