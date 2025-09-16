"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import PillNav from "@/components/PillNav";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { FileSpreadsheet, Plus, RefreshCw, Search, FileText, FileType } from "lucide-react";
import { Input } from "@/components/ui/input";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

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
  const router = useRouter();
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
      let query;
      let data = null;
      let error = null;
      
      if (userRole === 'admin') {
        // Admin sees all expenses under their admin_id
        query = supabaseClient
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
        
        const result = await query;
        data = result.data;
        error = result.error;
      } else if (userRole === 'manager') {
        // Manager sees expenses from their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabaseClient
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            query = supabaseClient
              .from('expenses')
              .select(`
                *,
                merchandisers:merchandiser_id (id, fullname, email),
                expense_categories:category_id (id, name, description)
              `)
              .in('merchandiser_id', merchandiserIds)
              .order('date', { ascending: false });
            
            // Apply status filter if provided
            if (statusFilter) {
              query = query.eq('status', statusFilter);
            }
            
            const result = await query;
            data = result.data;
            error = result.error;
          } else {
            // No merchandisers assigned, return empty result
            data = [];
            error = null;
          }
        } else {
          // No profile ID, return empty result
          data = [];
          error = null;
        }
      } else {
        // Other roles cannot access expenses
        data = [];
        error = null;
      }
      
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

  // Handle tab change and update URL
  const handleTabChange = (tab: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === 'all') {
      params.delete('status');
    } else {
      params.set('status', tab);
    }
    router.push(`/dashboard/expenses?${params.toString()}`, { scroll: false });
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
              <TableHead className="font-medium">S.No</TableHead>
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
            {expenses.map((expense, index) => (
              <TableRow key={expense.id} className="hover:bg-muted/30">
                <TableCell className="font-medium text-center">{index + 1}</TableCell>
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

  // Export functions
  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    // All Expenses Sheet
    const allExpensesData = expenses.map(expense => ({
      'Merchandiser': expense.merchandisers?.fullname || 'Unknown',
      'Date': formatDate(expense.date),
      'Category': expense.expense_categories?.name || 'Uncategorized',
      'Description': expense.description,
      'Amount': expense.amount,
      'Status': expense.status,
      'Created At': expense.createdat ? formatDate(expense.createdat) : 'N/A'
    }));
    const allExpensesSheet = XLSX.utils.json_to_sheet(allExpensesData);
    XLSX.utils.book_append_sheet(workbook, allExpensesSheet, 'All Expenses');
    
    // Summary Sheet
    const summaryData = [
      { 'Metric': 'Total Expenses', 'Value': formatCurrency(totalExpenses) },
      { 'Metric': 'Pending Count', 'Value': pendingCount },
      { 'Metric': 'Approved Amount', 'Value': formatCurrency(approvedAmount) },
      { 'Metric': 'Rejected Amount', 'Value': formatCurrency(rejectedAmount) },
      { 'Metric': 'Total Records', 'Value': expenses.length }
    ];
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(dataBlob, `expenses-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToPDF = async () => {
    const element = document.getElementById('expenses-content');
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
    
    pdf.save(`expenses-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToWord = () => {
    let content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Expenses Report</title>
      </head>
      <body>
        <h1>Expense Approvals Report</h1>
        <p>Generated on: ${new Date().toLocaleDateString()}</p>
        
        <h2>Summary</h2>
        <ul>
          <li>Total Expenses: ${formatCurrency(totalExpenses)}</li>
          <li>Pending Approval: ${pendingCount}</li>
          <li>Approved Amount: ${formatCurrency(approvedAmount)}</li>
          <li>Rejected Amount: ${formatCurrency(rejectedAmount)}</li>
          <li>Total Records: ${expenses.length}</li>
        </ul>
        
        <h2>Expense Details</h2>
    `;
    
    expenses.forEach(expense => {
      content += `
        <h3>${expense.merchandisers?.fullname || 'Unknown'}</h3>
        <p><strong>Date:</strong> ${formatDate(expense.date)}</p>
        <p><strong>Category:</strong> ${expense.expense_categories?.name || 'Uncategorized'}</p>
        <p><strong>Description:</strong> ${expense.description}</p>
        <p><strong>Amount:</strong> ${formatCurrency(expense.amount)}</p>
        <p><strong>Status:</strong> ${expense.status}</p>
        <hr>
      `;
    });
    
    content += `</body></html>`;
    
    const blob = new Blob([content], { type: 'application/msword' });
    saveAs(blob, `expenses-report-${new Date().toISOString().split('T')[0]}.doc`);
  };

  return (
    <div className="container mx-auto py-6 space-y-8" id="expenses-content">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Expense Approvals</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchExpenses}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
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
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
              <CardDescription>This month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
              <CardDescription>Number of requests</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingCount}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CardDescription>This month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(approvedAmount)}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
              <CardDescription>This month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(rejectedAmount)}</div>
            </CardContent>
          </Card>
        </MagicCard>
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
        <div className="flex items-center justify-between">
          <PillNav
            items={[
              {
                label: "All",
                href: "#all",
                ariaLabel: "View all expenses"
              },
              {
                label: "Pending",
                href: "#pending",
                ariaLabel: "View pending expenses"
              },
              {
                label: "Approved",
                href: "#approved",
                ariaLabel: "View approved expenses"
              },
              {
                label: "Rejected",
                href: "#rejected",
                ariaLabel: "View rejected expenses"
              }
            ]}
            activeHref={`#${getCurrentTab()}`}
            className="relative"
            onItemClick={(href) => {
              const tab = href.replace('#', '');
              handleTabChange(tab);
            }}
          />
        </div>
        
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