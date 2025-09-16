"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { format, isValid, parseISO, subDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { Calendar } from "@/components/ui/calendar";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Popover, PopoverContent, PopoverTrigger 
} from "@/components/ui/popover";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { CalendarIcon, RefreshCw, Search, Users, FileSpreadsheet, FileText, FileType } from "lucide-react";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface MerchandiserAttendance {
  id: string;
  merchandiser_id: string;
  login_date: string;
  login_time: string;
  logout_time?: string;
  total_hours?: number;
  status: string;
  location?: string;
  notes?: string;
  admin_id?: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
  };
}

interface MerchandiserSession {
  id: string;
  merchandiser_id: string;
  status: string;
  login_time: string;
  logout_time?: string;
  stores_visited: number;
  total_distance_km: number;
  admin_id?: string;
}

export default function AttendanceClient() {
  const [attendanceRecords, setAttendanceRecords] = useState<MerchandiserAttendance[]>([]);
  const [activeSessions, setActiveSessions] = useState<MerchandiserSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Date filter
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [dateRange, setDateRange] = useState<"today" | "week" | "month" | "all">("all");
  
  // Status filter
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchSessions = async () => {
    setLoadingSessions(true);
    try {
      if (!user?.id) return;
      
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
      
      // Fetch data based on user role
      let data = null;
      let error = null;
      
      if (userRole === 'admin') {
        // Admin sees all sessions under their admin_id
        const result = await supabaseClient
          .from('merchandiser_sessions')
          .select('*')
          .eq('admin_id', user.id)
          .order('login_time', { ascending: false });
        data = result.data;
        error = result.error;
      } else if (userRole === 'manager') {
        // Manager sees sessions from their assigned merchandisers
        if (userProfileId) {
          const { data: managedMerchandisers } = await supabaseClient
            .from('manager_managed_merchandisers')
            .select('merchandiser_id')
            .eq('manager_id', userProfileId);
          
          if (managedMerchandisers && managedMerchandisers.length > 0) {
            const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
            
            const result = await supabaseClient
              .from('merchandiser_sessions')
              .select('*')
              .in('merchandiser_id', merchandiserIds)
              .order('login_time', { ascending: false });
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
        // Other roles cannot access attendance data
        data = [];
        error = null;
      }
      
      if (error) {
        console.error('Error fetching sessions:', error);
        return;
      }
      
      setActiveSessions(data || []);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setLoadingSessions(false);
    }
  };

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      console.log("Fetching attendance records...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Build query with admin_id filter
      let query = supabaseClient
        .from('merchandiser_attendance')
        .select(`
          *,
          profiles:merchandiser_id (id, fullname, email)
        `)
        .eq('admin_id', user.id)
        .order('login_date', { ascending: false })
        .limit(100);
      
      // Apply date filter if provided
      if (date) {
        const formattedDate = format(date, 'yyyy-MM-dd');
        query = query.eq('login_date', formattedDate);
      }
      else if (dateRange === "today") {
        const today = format(new Date(), 'yyyy-MM-dd');
        query = query.eq('login_date', today);
      }
      else if (dateRange === "week") {
        const weekAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
        query = query.gte('login_date', weekAgo);
      }
      else if (dateRange === "month") {
        const monthAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd');
        query = query.gte('login_date', monthAgo);
      }
      
      // Apply status filter if provided
      if (statusFilter && statusFilter !== "all") {
        query = query.eq('status', statusFilter);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching attendance records:', error);
        setAttendanceRecords([]);
        return;
      }
      
      console.log('Fetched attendance records:', data);
      setAttendanceRecords(data || []);
      
      // Also fetch the sessions
      fetchSessions();
    } catch (error) {
      console.error('Error fetching attendance:', error instanceof Error ? error.message : String(error), error);
      setAttendanceRecords([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when component mounts or when filters change
  useEffect(() => {
    if (user) {
      fetchAttendance();
    }
  }, [user, date, dateRange, statusFilter]);

  // Filter attendance by search query
  const filteredAttendance = attendanceRecords.filter(record => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      record.profiles?.fullname?.toLowerCase().includes(query) ||
      record.status?.toLowerCase().includes(query) ||
      record.location?.toLowerCase().includes(query)
    );
  });

  // Calculate metrics
  const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
  const absentCount = attendanceRecords.filter(record => record.status === 'absent').length;
  const lateCount = attendanceRecords.filter(record => record.status === 'late').length;
  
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
  
  // Format time
  const formatTime = (timeString?: string) => {
    if (!timeString) return '';
    
    try {
      // Handle both ISO timestamps and time-only strings
      if (timeString.includes('T')) {
        const date = parseISO(timeString);
        if (!isValid(date)) return 'Invalid time';
        return format(date, 'h:mm a');
      } else {
        // Simple time format (assuming HH:MM:SS)
        return timeString.split(':').slice(0, 2).join(':');
      }
    } catch (error) {
      console.error('Error formatting time:', error);
      return 'Invalid time';
    }
  };
  
  // Calculate hours worked
  const calculateHoursWorked = (record: MerchandiserAttendance) => {
    if (record.total_hours) {
      return `${record.total_hours} hrs`;
    }
    
    if (!record.login_time || !record.logout_time) {
      return '-';
    }
    
    try {
      // For simplicity, assuming these are timestamps or can be parsed
      let loginDate, logoutDate;
      
      if (record.login_time.includes('T')) {
        loginDate = new Date(record.login_time);
      } else {
        // Combine date and time
        loginDate = new Date(`${record.login_date}T${record.login_time}`);
      }
      
      if (record.logout_time.includes('T')) {
        logoutDate = new Date(record.logout_time);
      } else {
        // Combine date and time
        logoutDate = new Date(`${record.login_date}T${record.logout_time}`);
      }
      
      const diffMs = logoutDate.getTime() - loginDate.getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);
      
      return `${diffHrs.toFixed(2)} hrs`;
    } catch (error) {
      console.error('Error calculating hours:', error);
      return '-';
    }
  };

  // Reset filters
  const resetFilters = () => {
    setDate(undefined);
    setDateRange("all");
    setStatusFilter("all");
    setSearchQuery("");
  };

  // Export functions
  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    // Attendance Records Sheet
    const attendanceData = filteredAttendance.map(record => ({
      'Merchandiser': record.profiles?.fullname || 'Unknown',
      'Login Date': formatDate(record.login_date),
      'Login Time': formatTime(record.login_time),
      'Logout Time': record.logout_time ? formatTime(record.logout_time) : 'N/A',
      'Total Hours': record.total_hours || calculateHoursWorked(record),
      'Status': record.status,
      'Location': record.location || 'N/A',
      'Notes': record.notes || 'N/A'
    }));
    const attendanceSheet = XLSX.utils.json_to_sheet(attendanceData);
    XLSX.utils.book_append_sheet(workbook, attendanceSheet, 'Attendance Records');
    
    // Active Sessions Sheet
    const sessionsData = activeSessions.map(session => ({
      'Merchandiser ID': session.merchandiser_id,
      'Status': session.status,
      'Login Time': formatTime(session.login_time),
      'Logout Time': session.logout_time ? formatTime(session.logout_time) : 'N/A',
      'Stores Visited': session.stores_visited,
      'Total Distance (km)': session.total_distance_km
    }));
    const sessionsSheet = XLSX.utils.json_to_sheet(sessionsData);
    XLSX.utils.book_append_sheet(workbook, sessionsSheet, 'Active Sessions');
    
    // Summary Sheet
    const summaryData = [
      { 'Metric': 'Total Attendance Records', 'Value': attendanceRecords.length },
      { 'Metric': 'Active Sessions', 'Value': activeSessions.length },
      { 'Metric': 'Filtered Records', 'Value': filteredAttendance.length }
    ];
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(dataBlob, `attendance-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToPDF = async () => {
    const element = document.getElementById('attendance-content');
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
    
    pdf.save(`attendance-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToWord = () => {
    let content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Attendance Report</title>
      </head>
      <body>
        <h1>Attendance Report</h1>
        <p>Generated on: ${new Date().toLocaleDateString()}</p>
        
        <h2>Summary</h2>
        <ul>
          <li>Total Attendance Records: ${attendanceRecords.length}</li>
          <li>Active Sessions: ${activeSessions.length}</li>
          <li>Filtered Records: ${filteredAttendance.length}</li>
        </ul>
        
        <h2>Attendance Records</h2>
    `;
    
    filteredAttendance.forEach(record => {
      content += `
        <h3>${record.profiles?.fullname || 'Unknown'}</h3>
        <p><strong>Login Date:</strong> ${formatDate(record.login_date)}</p>
        <p><strong>Login Time:</strong> ${formatTime(record.login_time)}</p>
        <p><strong>Logout Time:</strong> ${record.logout_time ? formatTime(record.logout_time) : 'N/A'}</p>
        <p><strong>Total Hours:</strong> ${record.total_hours || calculateHoursWorked(record)}</p>
        <p><strong>Status:</strong> ${record.status}</p>
        <p><strong>Location:</strong> ${record.location || 'N/A'}</p>
        <p><strong>Notes:</strong> ${record.notes || 'N/A'}</p>
        <hr>
      `;
    });
    
    content += `</body></html>`;
    
    const blob = new Blob([content], { type: 'application/msword' });
    saveAs(blob, `attendance-report-${new Date().toISOString().split('T')[0]}.doc`);
  };

  return (
    <div className="container mx-auto py-6 space-y-8" id="attendance-content">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Attendance Management</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={resetFilters}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset Filters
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
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Present</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-green-600" />
                <div className="text-2xl font-bold">{presentCount}</div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Absent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-red-600" />
                <div className="text-2xl font-bold">{absentCount}</div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Late</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-yellow-600" />
                <div className="text-2xl font-bold">{lateCount}</div>
              </div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>
      
      <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
        <Card>
          <CardHeader>
            <CardTitle>Attendance Records</CardTitle>
            <CardDescription>View and filter attendance records for your team</CardDescription>
          </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex flex-col gap-2 min-w-[200px]">
              <label className="text-sm font-medium">Date Filter</label>
              <div className="flex gap-2">
                <Select
                  value={dateRange}
                  onValueChange={(value) => {
                    setDateRange(value as "today" | "week" | "month" | "all");
                    setDate(undefined);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">Last 7 Days</SelectItem>
                    <SelectItem value="month">Last 30 Days</SelectItem>
                  </SelectContent>
                </Select>
                
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={`
                        justify-start text-left font-normal w-full
                        ${date ? "text-foreground" : "text-muted-foreground"}
                      `}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(newDate) => {
                        setDate(newDate);
                        setDateRange("all");
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            
            <div className="flex flex-col gap-2 min-w-[150px]">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="late">Late</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Search</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search merchandisers..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : filteredAttendance.length === 0 ? (
            <div className="border rounded-md p-4">
              <p className="text-muted-foreground text-center py-8">
                No attendance records found
              </p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-medium">S.No</TableHead>
                    <TableHead className="font-medium">Merchandiser</TableHead>
                    <TableHead className="font-medium">Date</TableHead>
                    <TableHead className="font-medium">Login Time</TableHead>
                    <TableHead className="font-medium">Logout Time</TableHead>
                    <TableHead className="font-medium">Hours</TableHead>
                    <TableHead className="font-medium">Session Info</TableHead>
                    <TableHead className="font-medium">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendance.map((record, index) => {
                    // Find matching session for this attendance record
                    const session = activeSessions.find(s => 
                      s.merchandiser_id === record.merchandiser_id && 
                      s.login_time?.includes(record.login_date)
                    );
                    
                    return (
                      <TableRow key={record.id} className="hover:bg-muted/30">
                        <TableCell className="font-medium text-center">{index + 1}</TableCell>
                        <TableCell>
                          <div className="font-medium">
                            {record.profiles?.fullname || 'Unknown'}
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(record.login_date)}</TableCell>
                        <TableCell>
                          {formatTime(record.login_time)}
                        </TableCell>
                        <TableCell>
                          {record.logout_time ? formatTime(record.logout_time) : '-'}
                        </TableCell>
                        <TableCell>
                          {calculateHoursWorked(record)}
                        </TableCell>
                        <TableCell>
                          {session ? (
                            <div className="text-xs">
                              <div className="font-medium text-green-600">active</div>
                              <div>Stores: {session.stores_visited || 0}</div>
                              <div>Distance: {session.total_distance_km || 0} km</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">No active session</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            record.status === 'present' 
                              ? 'bg-green-100 text-green-800' 
                              : record.status === 'absent' 
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {record.status}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      </MagicCard>
      
      <div className="text-right text-sm text-muted-foreground">
        Showing {filteredAttendance.length} of {attendanceRecords.length} records
      </div>
    </div>
  );
} 