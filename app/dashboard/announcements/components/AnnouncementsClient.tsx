"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/auth-context";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from "@/components/ui/table";
import { BellRing, Plus, RefreshCw, Search, Upload, X, FileSpreadsheet, FileText, FileType } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

interface Announcement {
  id: string;
  title: string;
  message: string; // This field is different from your interface
  is_active: boolean;
  priority?: string;
  target_role?: string;
  image_url?: string; // New field for image URL
  created_by: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
  profiles?: {
    id: string;
    fullname: string;
    email?: string;
  };
  announcement_reads?: {
    id: string;
    user_id: string; // This field is different from your interface
    read_at: string;
  }[];
}

export default function AnnouncementsClient() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    priority: "normal",
    image: null as File | null
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const { user } = useAuth();
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      console.log("Fetching announcements data...");
      
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Use the API to get announcements
      const response = await fetch(`/api/announcements?admin_id=${user.id}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch announcements: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('Fetched announcements:', result.data);
      setAnnouncements(result.data || []);
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : String(error), error);
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when component mounts
  useEffect(() => {
    if (user) {
      fetchAnnouncements();
    }
  }, [user]);

  // Filter announcements by search query
  const filteredAnnouncements = announcements.filter(announcement => {
    if (!searchQuery) return true;
    
         const query = searchQuery.toLowerCase();
     return (
       announcement.title?.toLowerCase().includes(query) ||
       announcement.message?.toLowerCase().includes(query) ||
       announcement.priority?.toLowerCase().includes(query) ||
       announcement.profiles?.fullname?.toLowerCase().includes(query)
     );
  });

  // Calculate metrics
  const activeAnnouncements = announcements.filter(a => a.is_active).length;
  const inactiveAnnouncements = announcements.filter(a => !a.is_active).length;
  
  // Calculate read rate for active announcements
  const calculateReadRate = () => {
    if (announcements.length === 0) return 0;
    
    // Get all users who have read any announcement
    let totalReads = 0;
    let totalPossibleReads = 0;
    
    announcements.forEach(announcement => {
      if (announcement.announcement_reads && announcement.announcement_reads.length > 0) {
        totalReads += announcement.announcement_reads.length;
        // For simplicity we're assuming each announcement could be read by same number of people
        // In a real implementation, you'd compare against the total number of users/merchandisers
        totalPossibleReads += 10; // assuming 10 users as placeholder
      }
    });
    
    return totalPossibleReads > 0 ? Math.round((totalReads / totalPossibleReads) * 100) : 0;
  };
  
  const readRate = calculateReadRate();
  const highPriorityAnnouncements = announcements.filter(a => a.priority === 'high').length;

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  // Get excerpt from content
  const getExcerpt = (content: string, maxLength: number = 100) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const AnnouncementsList = ({ announcements }: { announcements: Announcement[] }) => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      );
    }
    
    if (announcements.length === 0) {
      return (
        <div className="border rounded-md p-4">
          <p className="text-muted-foreground text-center py-8">
            No announcements found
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
              <TableHead className="font-medium">Title</TableHead>
              <TableHead className="font-medium">Date</TableHead>
              <TableHead className="font-medium">Status</TableHead>
              <TableHead className="font-medium">Priority</TableHead>
              <TableHead className="font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {announcements.map((announcement, index) => (
              <TableRow key={announcement.id} className="hover:bg-muted/30">
                <TableCell className="font-medium text-center">{index + 1}</TableCell>
                <TableCell>
                  <div className="font-medium">
                    {announcement.title}
                  </div>
                                     <div className="text-sm text-muted-foreground mt-1">
                     {getExcerpt(announcement.message)}
                   </div>
                  {announcement.image_url && (
                    <div className="mt-2">
                      <img 
                        src={announcement.image_url} 
                        alt="Announcement" 
                        className="w-16 h-16 object-cover rounded-md border"
                      />
                    </div>
                  )}
                </TableCell>
                <TableCell>{formatDate(announcement.createdat)}</TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    announcement.is_active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {announcement.is_active ? 'Active' : 'Inactive'}
                  </div>
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    announcement.priority === 'high' 
                      ? 'bg-red-100 text-red-800' 
                      : announcement.priority === 'medium' 
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {announcement.priority || 'Normal'}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8"
                    onClick={() => viewAnnouncementDetails(announcement)}
                  >
                    View Details
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  // Get unread announcements
  const getUnreadStats = () => {
    // This is a simplified version. In a real implementation, you'd compare
    // against the total number of users who should have read each announcement
    const unreadByUser: Record<string, number> = {};
    
    announcements.forEach(announcement => {
      if (announcement.is_active && announcement.announcement_reads) {
        // For each user who hasn't read, increment their unread count
        // This is simplified - you'd need to fetch all users and compare
      }
    });
    
    return Object.entries(unreadByUser).slice(0, 5);
  };

  // View announcement details
  const viewAnnouncementDetails = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setIsDetailsModalOpen(true);
    
    // Also mark as read
    markAsRead(announcement.id);
  };

  // Mark an announcement as read
  const markAsRead = async (announcementId: string) => {
    try {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      const response = await fetch('/api/announcement-reads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          announcement_id: announcementId,
          user_id: user.id
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to mark announcement as read: ${response.statusText}`);
      }
      
      // Refresh announcements to get updated read status
      fetchAnnouncements();
    } catch (error) {
      console.error('Error marking announcement as read:', error);
    }
  };

  // Handle image upload
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (1MB = 1024 * 1024 bytes)
      if (file.size > 1024 * 1024) {
        alert("Image size must be less than 1MB");
        return;
      }
      
      // Check file type
      if (!file.type.startsWith('image/')) {
        alert("Please select an image file");
        return;
      }
      
      setFormData(prev => ({ ...prev, image: file }));
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const removeImage = () => {
    setFormData(prev => ({ ...prev, image: null }));
    setImagePreview(null);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      title: "",
      message: "",
      priority: "normal",
      image: null
    });
    setImagePreview(null);
  };

  // Create a new announcement
  const handleCreateAnnouncement = async () => {
    if (!formData.title.trim() || !formData.message.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      if (!user?.id) {
        console.error("No user ID available");
        return;
      }
      
      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title);
      formDataToSend.append('message', formData.message);
      formDataToSend.append('priority', formData.priority);
      formDataToSend.append('created_by', user.id);
      formDataToSend.append('is_active', 'true');
      formDataToSend.append('admin_id', user.id);
      
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }
      
      const response = await fetch('/api/announcements', {
        method: 'POST',
        body: formDataToSend
      });
      
      if (!response.ok) {
        throw new Error(`Failed to create announcement: ${response.statusText}`);
      }
      
      // Reset form and close modal
      resetForm();
      setIsCreateModalOpen(false);
      
      // Refresh announcements list
      fetchAnnouncements();
    } catch (error) {
      console.error('Error creating announcement:', error);
      alert('Failed to create announcement. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Export functions
  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    // Announcements Sheet
    const announcementsData = filteredAnnouncements.map(announcement => ({
      'Title': announcement.title,
      'Message': announcement.message,
      'Priority': announcement.priority || 'normal',
      'Target Role': announcement.target_role || 'all',
      'Is Active': announcement.is_active ? 'Yes' : 'No',
      'Created By': announcement.profiles?.fullname || 'Unknown',
      'Created At': announcement.createdat ? formatDate(announcement.createdat) : 'N/A',
      'Updated At': announcement.updatedat ? formatDate(announcement.updatedat) : 'N/A',
      'Read Count': announcement.announcement_reads?.length || 0,
      'Image URL': announcement.image_url || 'N/A'
    }));
    const announcementsSheet = XLSX.utils.json_to_sheet(announcementsData);
    XLSX.utils.book_append_sheet(workbook, announcementsSheet, 'Announcements');
    
    // Summary Sheet
    const summaryData = [
      { 'Metric': 'Total Announcements', 'Value': announcements.length },
      { 'Metric': 'Active Announcements', 'Value': announcements.filter(a => a.is_active).length },
      { 'Metric': 'Inactive Announcements', 'Value': announcements.filter(a => !a.is_active).length },
      { 'Metric': 'High Priority Announcements', 'Value': announcements.filter(a => a.priority === 'high').length },
      { 'Metric': 'Normal Priority Announcements', 'Value': announcements.filter(a => a.priority === 'normal').length },
      { 'Metric': 'Low Priority Announcements', 'Value': announcements.filter(a => a.priority === 'low').length },
      { 'Metric': 'Total Read Rate', 'Value': `${calculateReadRate()}%` }
    ];
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(dataBlob, `announcements-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToPDF = async () => {
    const element = document.getElementById('announcements-content');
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
    
    pdf.save(`announcements-report-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToWord = () => {
    let content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Announcements Report</title>
      </head>
      <body>
        <h1>Announcements Report</h1>
        <p>Generated on: ${new Date().toLocaleDateString()}</p>
        
        <h2>Summary</h2>
        <ul>
          <li>Total Announcements: ${announcements.length}</li>
          <li>Active Announcements: ${announcements.filter(a => a.is_active).length}</li>
          <li>Inactive Announcements: ${announcements.filter(a => !a.is_active).length}</li>
          <li>High Priority Announcements: ${announcements.filter(a => a.priority === 'high').length}</li>
          <li>Normal Priority Announcements: ${announcements.filter(a => a.priority === 'normal').length}</li>
          <li>Low Priority Announcements: ${announcements.filter(a => a.priority === 'low').length}</li>
          <li>Total Read Rate: ${calculateReadRate()}%</li>
        </ul>
        
        <h2>Announcement Details</h2>
    `;
    
    filteredAnnouncements.forEach(announcement => {
      content += `
        <h3>${announcement.title}</h3>
        <p><strong>Message:</strong> ${announcement.message}</p>
        <p><strong>Priority:</strong> ${announcement.priority || 'normal'}</p>
        <p><strong>Target Role:</strong> ${announcement.target_role || 'all'}</p>
        <p><strong>Is Active:</strong> ${announcement.is_active ? 'Yes' : 'No'}</p>
        <p><strong>Created By:</strong> ${announcement.profiles?.fullname || 'Unknown'}</p>
        <p><strong>Created At:</strong> ${announcement.createdat ? formatDate(announcement.createdat) : 'N/A'}</p>
        <p><strong>Updated At:</strong> ${announcement.updatedat ? formatDate(announcement.updatedat) : 'N/A'}</p>
        <p><strong>Read Count:</strong> ${announcement.announcement_reads?.length || 0}</p>
        <p><strong>Image URL:</strong> ${announcement.image_url || 'N/A'}</p>
        <hr>
      `;
    });
    
    content += `</body></html>`;
    
    const blob = new Blob([content], { type: 'application/msword' });
    saveAs(blob, `announcements-report-${new Date().toISOString().split('T')[0]}.doc`);
  };

  return (
    <div className="container mx-auto py-6 space-y-8" id="announcements-content">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Announcements</h1>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchAnnouncements}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Company Announcement
          </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Announcement</DialogTitle>
                <DialogDescription>
                  Share important information with your team. Add text and optionally include an image (max 1MB).
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Enter announcement title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    placeholder="Enter your announcement message"
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="image">Image (Optional - Max 1MB)</Label>
                  <div className="mt-2">
                    {imagePreview ? (
                      <div className="relative inline-block">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="max-w-full h-32 object-cover rounded-md border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 p-0"
                          onClick={removeImage}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-gray-300 rounded-md p-4 text-center">
                        <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                        <input
                          type="file"
                          id="image"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                        <label htmlFor="image" className="cursor-pointer text-blue-600 hover:text-blue-800">
                          Click to upload image
                        </label>
                        <p className="text-xs text-gray-500 mt-1">Max size: 1MB</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateAnnouncement} disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Create Announcement"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          
          {/* Announcement Details Modal */}
          <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
            <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Announcement Details</DialogTitle>
                <DialogDescription>
                  View the complete announcement information
                </DialogDescription>
              </DialogHeader>
              {selectedAnnouncement && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Title</Label>
                    <div className="text-lg font-semibold mt-1">{selectedAnnouncement.title}</div>
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Message</Label>
                    <div className="mt-1 p-3 bg-muted rounded-md whitespace-pre-wrap">
                      {selectedAnnouncement.message}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Priority</Label>
                      <div className="mt-1">
                        <Badge variant={
                          selectedAnnouncement.priority === 'high' ? 'destructive' :
                          selectedAnnouncement.priority === 'urgent' ? 'destructive' :
                          selectedAnnouncement.priority === 'low' ? 'secondary' :
                          'default'
                        }>
                          {selectedAnnouncement.priority || 'Normal'}
                        </Badge>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                      <div className="mt-1">
                        <Badge variant={selectedAnnouncement.is_active ? 'default' : 'secondary'}>
                          {selectedAnnouncement.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Created</Label>
                    <div className="mt-1">{formatDate(selectedAnnouncement.createdat)}</div>
                  </div>
                  
                  {selectedAnnouncement.image_url && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Image</Label>
                      <div className="mt-2">
                        <img 
                          src={selectedAnnouncement.image_url} 
                          alt="Announcement" 
                          className="max-w-full h-48 object-contain rounded-md border"
                        />
                      </div>
                    </div>
                  )}
                  
                  {selectedAnnouncement.profiles && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Created By</Label>
                      <div className="mt-1">{selectedAnnouncement.profiles.fullname}</div>
                    </div>
                  )}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search announcements..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="text-sm text-gray-500 whitespace-nowrap">
          {filteredAnnouncements.length} announcement{filteredAnnouncements.length !== 1 ? 's' : ''} found
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle>All Announcements</CardTitle>
              <CardDescription>Manage announcements for your team</CardDescription>
            </CardHeader>
            <CardContent>
              <AnnouncementsList announcements={filteredAnnouncements} />
            </CardContent>
          </Card>
        </MagicCard>
        
        <div className="space-y-6">
          <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
            <Card>
              <CardHeader>
                <CardTitle>Announcement Stats</CardTitle>
                <CardDescription>Overview of your announcements</CardDescription>
              </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Active</span>
                <span className="font-medium">{activeAnnouncements}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Inactive</span>
                <span className="font-medium">{inactiveAnnouncements}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Read Rate</span>
                <span className="font-medium">{readRate}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">High Priority</span>
                <span className="font-medium">{highPriorityAnnouncements}</span>
              </div>
            </CardContent>
          </Card>
          </MagicCard>
          
          <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
            <Card>
              <CardHeader>
                <CardTitle>Unread Announcements</CardTitle>
                <CardDescription>Announcements not read by team</CardDescription>
              </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center items-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
                </div>
              ) : getUnreadStats().length > 0 ? (
                <div className="space-y-4">
                  {getUnreadStats().map(([merchandiserId, count]) => (
                    <div key={merchandiserId} className="flex justify-between items-center p-2 border-b">
                      <span>Merchandiser ID: {merchandiserId}</span>
                      <Badge variant="outline">{count} unread</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border rounded-md p-4">
                  <p className="text-muted-foreground text-center py-8">No unread announcements</p>
                </div>
              )}
            </CardContent>
          </Card>
          </MagicCard>
        </div>
      </div>
    </div>
  );
} 