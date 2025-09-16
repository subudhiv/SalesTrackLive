"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MagicCard from "@/components/MagicCard";
import { 
  Calendar, 
  Check, 
  Clock, 
  RefreshCw, 
  Search, 
  X, 
  Filter,
  Download,
  Printer,
  Eye,
  DollarSign,
  FileText,
  AlertCircle
} from "lucide-react";
import PillNav from "@/components/PillNav";

interface Bill {
  id: string;
  bill_number: string;
  order_id: string;
  order_type: 'visit_order' | 'direct_order';
  store_name: string;
  customer_name: string;
  customer_phone: string;
  bill_date: string;
  due_date: string;
  total_amount: number;
  payment_status: 'pending' | 'paid' | 'overdue';
  payment_method: string;
  created_at: string;
  admin_id: string;
}

export default function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = new URLSearchParams(window.location.search);
  const activeTab = searchParams.get('status') || 'all';
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchBills = async () => {
    setLoading(true);
    try {
      console.log("Fetching bills...");
      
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
      
      // Fetch bills based on user role
      let data = null;
      let error = null;
      
      if (userRole === 'admin') {
        // Admin sees all bills under their admin_id
        const result = await supabaseClient
          .from('bills')
          .select('*')
          .eq('admin_id', user.id)
          .order('created_at', { ascending: false });
        data = result.data;
        error = result.error;
      } else if (userRole === 'manager') {
        // Manager sees bills from orders by their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabaseClient
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            // Get visits from these merchandisers
            const { data: visits } = await supabaseClient
              .from('visits')
              .select('id, questionnaire_data')
              .in('merchandiserid', merchandiserIds);
            
            if (visits && visits.length > 0) {
              // Extract order IDs from questionnaire data
              const orderIds = new Set();
              visits.forEach(visit => {
                if (visit.questionnaire_data) {
                  try {
                    const questionnaire = typeof visit.questionnaire_data === 'string'
                      ? JSON.parse(visit.questionnaire_data)
                      : visit.questionnaire_data;
                    
                    if (questionnaire.order && questionnaire.order.id) {
                      orderIds.add(questionnaire.order.id);
                    }
                  } catch (e) {
                    console.error("Error parsing questionnaire data:", e);
                  }
                }
              });
              
              if (orderIds.size > 0) {
                const uniqueOrderIds = Array.from(orderIds);
                
                // Fetch bills for these order IDs
                const result = await supabaseClient
                  .from('bills')
                  .select('*')
                  .in('order_id', uniqueOrderIds)
                  .order('created_at', { ascending: false });
                data = result.data;
                error = result.error;
              } else {
                data = [];
                error = null;
              }
            } else {
              data = [];
              error = null;
            }
          } else {
            data = [];
            error = null;
          }
        } else {
          data = [];
          error = null;
        }
      } else {
        // Other roles cannot access bills
        data = [];
        error = null;
      }
      
      if (error) {
        console.error('Error fetching bills:', error);
        setBills([]);
        return;
      }
      
      console.log('Fetched bills:', data);
      setBills(data || []);
    } catch (error) {
      console.error('Error fetching bills:', error instanceof Error ? error.message : String(error), error);
      setBills([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    if (user) {
      fetchBills();
    }
  }, [user]);

  // Filter bills by search query and date range
  const filteredBills = bills.filter(bill => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = (
        bill.bill_number?.toLowerCase().includes(query) ||
        bill.store_name?.toLowerCase().includes(query) ||
        bill.customer_name?.toLowerCase().includes(query) ||
        bill.payment_status?.toLowerCase().includes(query)
      );
      if (!matchesSearch) return false;
    }
    
    // Date range filter
    if (startDate || endDate) {
      const billDate = new Date(bill.bill_date);
      
      if (startDate) {
        const filterStartDate = new Date(startDate);
        if (billDate < filterStartDate) return false;
      }
      
      if (endDate) {
        const filterEndDate = new Date(endDate);
        if (billDate > filterEndDate) return false;
      }
    }
    
    return true;
  });

  // Calculate metrics
  const pendingCount = bills.filter(bill => bill.payment_status === 'pending').length;
  const paidCount = bills.filter(bill => bill.payment_status === 'paid').length;
  const overdueCount = bills.filter(bill => bill.payment_status === 'overdue').length;
  
  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    
    try {
      const date = parseISO(dateString);
      return format(date, 'MMM d, yyyy');
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    router.push(`/dashboard/bills?status=${value}`, { scroll: false });
  };
  
  // Get filtered bills based on status
  const getFilteredByStatus = (status: string) => {
    return filteredBills.filter(bill => 
      status === 'all' ? true : bill.payment_status === status
    );
  };

  const BillList = ({ bills }: { bills: Bill[] }) => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      );
    }
    
    if (bills.length === 0) {
      return (
        <div className="border rounded-md p-4">
          <p className="text-muted-foreground text-center py-8">
            No bills found
          </p>
        </div>
      );
    }
    
    return (
      <div className="border rounded-lg overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-medium">S.No</TableHead>
              <TableHead className="font-medium">Bill Number</TableHead>
              <TableHead className="font-medium">Customer</TableHead>
              <TableHead className="font-medium">Store</TableHead>
              <TableHead className="font-medium">Date</TableHead>
              <TableHead className="font-medium">Due Date</TableHead>
              <TableHead className="font-medium">Amount</TableHead>
              <TableHead className="font-medium">Status</TableHead>
              <TableHead className="font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills.map((bill, index) => (
              <TableRow key={bill.id} className="hover:bg-muted/30">
                <TableCell className="font-medium text-center">{index + 1}</TableCell>
                <TableCell>
                  <div className="font-medium">
                    {bill.bill_number}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {bill.order_type === 'visit_order' ? 'Visit Order' : 'Direct Order'}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">
                    {bill.customer_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {bill.customer_phone}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="max-w-[200px] truncate">
                    {bill.store_name}
                  </div>
                </TableCell>
                <TableCell>{formatDate(bill.bill_date)}</TableCell>
                <TableCell>{formatDate(bill.due_date)}</TableCell>
                <TableCell>
                  <div className="font-medium">
                    ₹{Number(bill.total_amount).toFixed(2)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    bill.payment_status === 'paid' 
                      ? 'bg-green-100 text-green-800' 
                      : bill.payment_status === 'overdue' 
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {bill.payment_status}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8"
                      onClick={() => router.push(`/dashboard/bills/view/${bill.id}`)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8"
                      onClick={() => router.push(`/dashboard/orders/bill/${bill.order_id}`)}
                    >
                      <Printer className="h-4 w-4 mr-1" />
                      Print
                    </Button>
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
        <h1 className="text-3xl font-bold">Bills</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchBills}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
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
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card className={activeTab === 'paid' ? 'ring-2 ring-primary ring-offset-2' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Paid</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-600" />
                <div className="text-2xl font-bold">{paidCount}</div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
          <Card className={activeTab === 'overdue' ? 'ring-2 ring-primary ring-offset-2' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <div className="text-2xl font-bold">{overdueCount}</div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card className={activeTab === 'all' ? 'ring-2 ring-primary ring-offset-2' : ''}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" />
                <div className="text-2xl font-bold">{bills.length}</div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>
      
      <div className="flex flex-col md:flex-row gap-4 items-start">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search bills..."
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
        <div className="flex items-center justify-between">
          <PillNav
            items={[
              {
                label: "Pending",
                href: "#pending",
                ariaLabel: "View pending bills"
              },
              {
                label: "Paid",
                href: "#paid",
                ariaLabel: "View paid bills"
              },
              {
                label: "Overdue",
                href: "#overdue",
                ariaLabel: "View overdue bills"
              },
              {
                label: "All Bills",
                href: "#all",
                ariaLabel: "View all bills"
              }
            ]}
            activeHref={`#${activeTab}`}
            className="relative"
            onItemClick={(href) => {
              const tab = href.replace('#', '');
              handleTabChange(tab);
            }}
          />
        </div>
        
        <TabsContent value="pending" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Bills</CardTitle>
              <CardDescription>Bills waiting for payment</CardDescription>
            </CardHeader>
            <CardContent>
              <BillList 
                bills={getFilteredByStatus('pending')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="paid" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Paid Bills</CardTitle>
              <CardDescription>Bills that have been paid</CardDescription>
            </CardHeader>
            <CardContent>
              <BillList 
                bills={getFilteredByStatus('paid')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="overdue" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Overdue Bills</CardTitle>
              <CardDescription>Bills past their due date</CardDescription>
            </CardHeader>
            <CardContent>
              <BillList 
                bills={getFilteredByStatus('overdue')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="all" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>All Bills</CardTitle>
              <CardDescription>View all generated bills</CardDescription>
            </CardHeader>
            <CardContent>
              <BillList 
                bills={filteredBills} 
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 