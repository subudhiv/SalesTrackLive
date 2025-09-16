"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/app/lib/supabase";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MagicCard from "@/components/MagicCard";
import { 
  MoreHorizontal, 
  Search,
  UserCheck,
  UserX,
  Users,
  MapPin,
  RefreshCw,
  Plus,
  Copy as CopyIcon,
  User,
  UserCog
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";
import { uploadImageClient } from "@/app/lib/clientCloudinary";
import imageCompression from "browser-image-compression";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TeamMember {
  id: string;
  fullname?: string;
  email?: string;
  phone?: string;
  region?: string;
  role?: string;
  status?: string;
  createdat?: string;
  is_active?: boolean;
  access_code?: string;
  avatar_url?: string;
  [key: string]: any;
}

export default function SalesPeoplePage() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [adminProfile, setAdminProfile] = useState<TeamMember | null>(null);
  const [activeRole, setActiveRole] = useState<string>("merchandiser");
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  
  // Fetch admin profile
  const fetchAdminProfile = async () => {
    if (!user) return;
    try {
      console.log("Fetching admin profile for user ID:", user.id);
      const { data, error } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (error) {
        console.error("Error fetching admin profile:", error);
        setAdminProfile(null);
        return;
      }
      console.log("Admin profile fetched:", data);
      console.log("Avatar URL:", data?.avatar_url);
      setAdminProfile(data);
    } catch (error) {
      console.error("Exception fetching admin profile:", error);
      setAdminProfile(null);
    }
  };

  // Function to fetch team members that can be called at any time
  const fetchTeamMembers = async () => {
    setIsLoading(true);
    try {
      console.log("Fetching team members data...");
      
      // Get the current user's ID from the session
      const { data: { session } } = await supabaseClient.auth.getSession();
      
      if (!session || !session.user) {
        console.error("No authenticated session found");
        throw new Error("You must be logged in to view team members");
      }
      
      const userId = session.user.id;
      console.log("Using authenticated user ID:", userId);
      
      // Fetch profiles with the selected role and admin_id filter
      const { data, error } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('admin_id', userId)
        .eq('role', activeRole)
        .order('createdat', { ascending: false });
      
      if (error) {
        console.error('Error fetching team members:', error);
        setTeamMembers([]);
        return;
      }
      
      console.log(`Fetched ${activeRole}s:`, data);
      setTeamMembers(data || []);
    } catch (error) {
      console.error('Error:', error);
      setTeamMembers([]);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Fetch team members when component mounts or role changes
  useEffect(() => {
    if (user) {
      fetchTeamMembers();
      fetchAdminProfile();
    }
  }, [user, activeRole]);
  
  // Filter team members by search query
  const filteredTeamMembers = teamMembers.filter(person => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      person.fullname?.toLowerCase().includes(query) ||
      person.email?.toLowerCase().includes(query) ||
      person.phone?.toLowerCase().includes(query) ||
      person.region?.toLowerCase().includes(query)
    );
  });

  // Count active and inactive team members
  const activeTeamMembers = teamMembers.filter(person => person.is_active !== false).length;
  const inactiveTeamMembers = teamMembers.filter(person => person.is_active === false).length;
  
  // Toggle team member active status
  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      // Get the current user's ID from the session
      const { data: { session } } = await supabaseClient.auth.getSession();
      
      if (!session || !session.user) {
        console.error("No authenticated session found");
        throw new Error("You must be logged in to update team members");
      }
      
      const userId = session.user.id;
      console.log("Using authenticated user ID for update:", userId);

      // If deactivating, clear access_code. If activating, generate a new one.
      let updateFields: any = {
        is_active: !currentStatus,
        updatedat: new Date().toISOString(),
      };
      if (currentStatus) {
        // Deactivating: clear access_code
        updateFields.access_code = null;
      } else {
        // Activating: generate new access_code
        updateFields.access_code = Math.random().toString(36).slice(-8).toUpperCase();
      }
      
      const { error } = await supabaseClient
        .from('profiles')
        .update(updateFields)
        .eq('id', id)
        .eq('admin_id', userId);
      
      if (error) {
        console.error('Error toggling status:', error);
        return;
      }
      
      // Refresh the data
      fetchTeamMembers();
    } catch (error) {
      console.error('Error in toggleStatus:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Sales Team Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchTeamMembers}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add New Member
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href="/dashboard/salespeople/add">
                  <User className="mr-2 h-4 w-4" /> Add Merchandiser
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/salespeople/add/manager">
                  <UserCog className="mr-2 h-4 w-4" /> Add Manager
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Team Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : teamMembers.length}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Members</CardTitle>
              <UserCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : activeTeamMembers}</div>
            </CardContent>
          </Card>
        </MagicCard>
        
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="239, 68, 68" clickEffect={true}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive Members</CardTitle>
              <UserX className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : inactiveTeamMembers}</div>
            </CardContent>
          </Card>
        </MagicCard>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search team members..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div>
          <Tabs defaultValue="merchandiser" value={activeRole} onValueChange={setActiveRole}>
            <TabsList>
              <TabsTrigger value="merchandiser">Merchandisers</TabsTrigger>
              <TabsTrigger value="manager">Managers</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Admin Details Table */}
      {adminProfile && (
        <div className="rounded-md border bg-muted/50 p-4 mb-6">
          <h2 className="text-xl font-semibold mb-2">Admin Details</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>S.No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Access Code</TableHead>
                <TableHead>Photo</TableHead>
                <TableHead>Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium text-center">1</TableCell>
                <TableCell>{adminProfile.fullname || 'Unnamed'}</TableCell>
                <TableCell>{adminProfile.email || 'No email'}</TableCell>
                <TableCell>{adminProfile.phone || 'No phone'}</TableCell>
                <TableCell>
                  <div className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-blue-100 text-blue-800`}>
                    Admin
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {adminProfile.access_code ? (
                      <>
                        <span className="font-mono text-sm">{adminProfile.access_code}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(adminProfile.access_code!);
                            toast({
                              title: "Copied!",
                              description: `Access code copied to clipboard.`,
                              duration: 1500,
                            });
                          }}
                          className="p-1 rounded hover:bg-gray-100"
                          title="Copy access code"
                        >
                          <CopyIcon className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                      {adminProfile?.avatar_url ? (
                        <img 
                          src={adminProfile.avatar_url} 
                          alt="Profile" 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            console.error("Image failed to load:", adminProfile.avatar_url);
                            e.currentTarget.onerror = null; 
                            e.currentTarget.src = `https://ui-avatars.com/api/?name=${
                              adminProfile.fullname?.split(" ").map(n => n[0]).join("") || "A"
                            }&size=96`;
                          }}
                        />
                      ) : (
                        <span className="text-lg font-bold text-gray-600">
                          {adminProfile.fullname
                            ? adminProfile.fullname.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
                            : "A"}
                        </span>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        
                        try {
                          console.log("File selected:", file.name);
                          
                          // Compress image
                          const compressed = await imageCompression(file, {
                            maxSizeMB: 0.1,
                            maxWidthOrHeight: 400,
                            useWebWorker: true
                          });
                          
                          console.log("Image compressed");
                          
                          // Upload to Cloudinary
                          const { url } = await uploadImageClient(compressed);
                          console.log("Uploaded to Cloudinary:", url);
                          
                          // Update profile with the new avatar_url
                          const { error } = await supabaseClient
                            .from("profiles")
                            .update({ 
                              avatar_url: url,
                              updatedat: new Date().toISOString() 
                            })
                            .eq("id", user?.id);
                            
                          if (error) {
                            console.error("Error updating profile:", error);
                            throw error;
                          }
                          
                          console.log("Avatar URL updated in database:", url);
                          
                          // Force a complete refresh of the page to ensure all components update
                          window.location.reload();
                        } catch (err) {
                          console.error("Upload error:", err);
                          toast({
                            title: "Error",
                            description: err instanceof Error ? err.message : "Failed to update photo",
                            variant: "destructive"
                          });
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        console.log("Button clicked");
                        fileInputRef.current?.click();
                      }}
                    >
                      Upload Photo
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/dashboard/admin/edit">
                      Edit
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>S.No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Access Code</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTeamMembers.length > 0 ? (
                filteredTeamMembers.map((person, index) => (
                  <TableRow key={person.id}>
                    <TableCell className="font-medium text-center">{index + 1}</TableCell>
                    <TableCell>
                      <div className="font-medium">{person.fullname || 'Unnamed'}</div>
                    </TableCell>
                    <TableCell>{person.email || 'No email'}</TableCell>
                    <TableCell>{person.phone || 'No phone'}</TableCell>
                    <TableCell>
                      <div className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        person.is_active !== false
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {person.is_active !== false ? 'Active' : 'Inactive'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {person.access_code ? (
                          <>
                            <span className="font-mono text-sm">{person.access_code}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(person.access_code!);
                                toast({
                                  title: "Copied!",
                                  description: `Access code copied to clipboard.`,
                                  duration: 1500,
                                });
                              }}
                              className="p-1 rounded hover:bg-gray-100"
                              title="Copy access code"
                            >
                              <CopyIcon className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/salespeople/${person.id}`}>
                              View Profile
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/dashboard/salespeople/edit/${person.id}`}>
                              Edit Details
                            </Link>
                          </DropdownMenuItem>
                          {person.role === 'manager' && (
                            <DropdownMenuItem asChild>
                              <Link href={`/dashboard/salespeople/manager/${person.id}/team`}>
                                Manage Team
                              </Link>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => toggleStatus(person.id, person.is_active !== false)}
                            className={
                              person.is_active !== false
                                ? 'text-amber-600 hover:bg-amber-50' 
                                : 'text-green-600 hover:bg-green-50'
                            }
                          >
                            {person.is_active !== false ? 'Deactivate Account' : 'Activate Account'}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    {activeRole === 'merchandiser' 
                      ? "No merchandisers found. Click 'Add New Member' to create your first merchandiser."
                      : "No managers found. Click 'Add New Member' to create your first manager."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}