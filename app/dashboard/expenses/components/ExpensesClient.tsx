"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { FileSpreadsheet, Plus, RefreshCw, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface Expense {
  id: string;
  merchandiser_id: string;
  date: string;
  amount: number;
  description: string;
  category_id?: string;
  status: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
  merchandisers?: {
    id: string;
    fullname: string;
    email?: string;
  };
  expense_categories?: {
    id: string;
    name: string;
    description?: string;
  };
}

export default function ExpensesClient() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [processingExpense, setProcessingExpense] = useState<string | null>(null);
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get('status');
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      console.log("Fetching expenses data...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Build query with admin_id filter
      let query = supabaseClient
        .from('expenses')
        .select(`
          *,
          merchandisers:merchandiser_id (id, fullname, email),
          expense_categories:category_id (id, name, description)
        `)
        .eq('admin_id', user.id)
        .order('date', { ascending: false });
      
      // Apply status filter if provided
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching expenses:', error);
        setExpenses([]);
        return;
      }
      
      console.log('Fetched expenses:', data);
      setExpenses(data || []);
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error), error);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when component mounts or when filters change
  useEffect(() => {
    if (user) {
      fetchExpenses();
    }
  }, [user, statusFilter]);

  // Filter expenses by search query
  const filteredExpenses = expenses.filter(expense => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      expense.description?.toLowerCase().includes(query) ||
      expense.merchandisers?.fullname?.toLowerCase().includes(query) ||
      expense.expense_categories?.name?.toLowerCase().includes(query) ||
      expense.status?.toLowerCase().includes(query)
    );
  });

  // Calculate metrics
  const totalExpenses = expenses.reduce((total, expense) => total + (expense.amount || 0), 0);
  const pendingExpenses = expenses.filter(expense => expense.status === 'pending');
  const pendingCount = pendingExpenses.length;
  const approvedExpenses = expenses.filter(expense => expense.status === 'approved');
  const approvedAmount = approvedExpenses.reduce((total, expense) => total + (expense.amount || 0), 0);
  const rejectedExpenses = expenses.filter(expense => expense.status === 'rejected');
  const rejectedAmount = rejectedExpenses.reduce((total, expense) => total + (expense.amount || 0), 0);

  // Format amount to currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  // Get current tab based on status filter
  const getCurrentTab = () => {
    if (statusFilter === 'pending') return 'pending';
    if (statusFilter === 'approved') return 'approved';
    if (statusFilter === 'rejected') return 'rejected';
    return 'all';
  };

  const ExpensesList = ({ expenses }: { expenses: Expense[] }) => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      );
    }
    
    if (expenses.length === 0) {
      return (
        <div className="border rounded-md p-4">
          <p className="text-muted-foreground text-center py-8">
            No expense claims found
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
              <TableHead className="font-medium">Date</TableHead>
              <TableHead className="font-medium">Category</TableHead>
              <TableHead className="font-medium">Description</TableHead>
              <TableHead className="font-medium text-right">Amount</TableHead>
              <TableHead className="font-medium">Status</TableHead>
              <TableHead className="font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id} className="hover:bg-muted/30">
                <TableCell>
                  <div className="font-medium">
                    {expense.merchandisers?.fullname || 'Unknown'}
                  </div>
                </TableCell>
                <TableCell>{formatDate(expense.date)}</TableCell>
                <TableCell>
                  {expense.expense_categories?.name || 'Uncategorized'}
                </TableCell>
                <TableCell>{expense.description}</TableCell>
                <TableCell className="text-right">
                  {formatCurrency(expense.amount)}
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    expense.status === 'approved' 
                      ? 'bg-green-100 text-green-800' 
                      : expense.status === 'rejected' 
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {expense.status}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8"
                    onClick={() => handleExpenseAction(expense.id, 'rejected')}
                    disabled={expense.status !== 'pending' || processingExpense === expense.id}
                  >
                    {processingExpense === expense.id ? 'Processing...' : 'Reject'}
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 ml-2"
                    onClick={() => handleExpenseAction(expense.id, 'approved')}
                    disabled={expense.status !== 'pending' || processingExpense === expense.id}
                  >
                    {processingExpense === expense.id ? 'Processing...' : 'Approve'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  // Handle expense approval or rejection
  const handleExpenseAction = async (expenseId: string, status: 'approved' | 'rejected') => {
    try {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      setProcessingExpense(expenseId);
      
      const response = await fetch('/api/expense-approvals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          expense_id: expenseId,
          approver_id: user.id,
          status,
          comments: status === 'approved' ? 'Approved by admin' : 'Rejected by admin'
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to ${status} expense: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log(`Expense ${status} successfully`, result);
      
      // Update local state
      setExpenses(prev => 
        prev.map(exp => exp.id === expenseId ? {...exp, status} : exp)
      );
      
      // Show a toast or some feedback
      alert(`Expense ${status} successfully`);
      
    } catch (error) {
      console.error(`Error ${status}ing expense:`, error);
      alert(`Error ${status}ing expense. Please try again.`);
    } finally {
      setProcessingExpense(null);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Expense Approvals</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchExpenses}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline">
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <CardDescription>This month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <CardDescription>Number of requests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingCount}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CardDescription>This month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(approvedAmount)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <CardDescription>This month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(rejectedAmount)}</div>
          </CardContent>
        </Card>
      </div>
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search expenses..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="text-sm text-gray-500 whitespace-nowrap">
          {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? 's' : ''} found
        </div>
      </div>
      
      <Tabs value={getCurrentTab()} className="w-full">
        <TabsList className="grid grid-cols-4 max-w-md">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>All Expenses</CardTitle>
              <CardDescription>View all expense claims from your team</CardDescription>
            </CardHeader>
            <CardContent>
              <ExpensesList expenses={filteredExpenses} />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="pending" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Expenses</CardTitle>
              <CardDescription>Expenses awaiting approval</CardDescription>
            </CardHeader>
            <CardContent>
              <ExpensesList 
                expenses={filteredExpenses.filter(e => e.status === 'pending')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="approved" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Approved Expenses</CardTitle>
              <CardDescription>Expense claims that have been approved</CardDescription>
            </CardHeader>
            <CardContent>
              <ExpensesList 
                expenses={filteredExpenses.filter(e => e.status === 'approved')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="rejected" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Rejected Expenses</CardTitle>
              <CardDescription>Expense claims that have been rejected</CardDescription>
            </CardHeader>
            <CardContent>
              <ExpensesList 
                expenses={filteredExpenses.filter(e => e.status === 'rejected')} 
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      <Card>
        <CardHeader>
          <CardTitle>Approval Activity</CardTitle>
          <CardDescription>Recent approval actions</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : expenses.length > 0 ? (
            <div className="space-y-4">
              {expenses
                .filter(e => e.status !== 'pending')
                .slice(0, 5)
                .map(expense => (
                  <div key={expense.id} className="flex justify-between items-center p-4 border rounded-md">
                    <div>
                      <div className="font-medium">{expense.merchandisers?.fullname || 'Unknown'}</div>
                      <div className="text-sm text-muted-foreground">{formatCurrency(expense.amount)} - {expense.description}</div>
                    </div>
                    <div className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      expense.status === 'approved' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {expense.status}
                    </div>
                  </div>
                ))
              }
            </div>
          ) : (
            <div className="border rounded-md p-4">
              <p className="text-muted-foreground text-center py-8">No recent approval activity</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 