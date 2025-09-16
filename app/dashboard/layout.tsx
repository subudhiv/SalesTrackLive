"use client";

import Link from "next/link";
import { 
  Briefcase, 
  Home, 
  LogOut, 
  Package, 
  Settings, 
  ShoppingCart, 
  Users, 
  Store, 
  ClipboardList,
  ChevronRight,
  ChevronLeft,
  PanelLeftClose,
  PanelLeftOpen,
  CreditCard,
  MapPin,
  BellRing,
  FileSpreadsheet,
  AlertCircle,
  LineChart,
  CalendarCheck,
  Calendar,
  Receipt,
  Trophy,
  Target,
  Award,
  BarChart3
} from "lucide-react";
import AuthGuard from "@/app/components/auth-guard";
import SignOutButton from "@/app/components/sign-out-button";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [adminProfile, setAdminProfile] = useState<any>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const { data } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setAdminProfile(data);
    };
    fetchProfile();
  }, [user]);

  const NavItem = ({ href, icon: Icon, label }: { href: string; icon: any; label: string }) => (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-accent",
        pathname === href || pathname?.startsWith(href) 
          ? "bg-accent text-accent-foreground" 
          : "text-muted-foreground hover:text-foreground",
        isSidebarCollapsed && "justify-center px-2"
      )}
    >
      <Icon className={cn("h-5 w-5", isSidebarCollapsed ? "mx-auto" : "")} />
      {!isSidebarCollapsed && <span>{label}</span>}
    </Link>
  );

  return (
    <AuthGuard>
      <div className="flex h-screen bg-background dark:bg-zinc-950">
        {/* Modern Sidebar */}
        <div 
          className={cn(
            "flex flex-col border-r border-border transition-all duration-300 ease-in-out relative",
            isSidebarCollapsed ? "w-16" : "w-64"
          )}
        >
          {/* Sidebar Header with Logo and Theme Toggle */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            {!isSidebarCollapsed ? (
              <div className="flex flex-col">
                <div className="font-bold text-xl text-primary">SalesTrackLive</div>
                <div className="text-xs text-muted-foreground">by Adishtu Tec Lab</div>
              </div>
            ) : (
              <div className="w-full flex justify-center">
                <ThemeToggle />
              </div>
            )}
            {!isSidebarCollapsed && (
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button 
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="p-1 rounded-full hover:bg-accent"
                >
                  <PanelLeftClose className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
          
          {/* Collapse/Expand Button - Always visible */}
          {isSidebarCollapsed && (
            <button 
              onClick={() => setIsSidebarCollapsed(false)}
              className="absolute -right-3 top-16 bg-primary text-primary-foreground p-1 rounded-full shadow-md hover:bg-primary/90 z-50"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          
          {/* Navigation Links */}
          <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
            <NavItem href="/dashboard" icon={Home} label="Dashboard" />
            <NavItem href="/dashboard/salespeople" icon={Users} label="Salespeople" />
            <NavItem href="/dashboard/orders" icon={ShoppingCart} label="Orders" />
            <NavItem href="/dashboard/bills" icon={Receipt} label="Bills" />
            <NavItem href="/dashboard/stores" icon={Store} label="Stores" />
            <NavItem href="/dashboard/inventory" icon={Package} label="Inventory" />
            <NavItem href="/dashboard/products" icon={Briefcase} label="Products" />
            <NavItem href="/dashboard/visits" icon={ClipboardList} label="Visits" />
            <NavItem href="/dashboard/payment-analysis" icon={CreditCard} label="Payment Analysis" />
            <NavItem href="/dashboard/analytics" icon={LineChart} label="Insider Information" />
            
            <Separator className="my-4" />
            
            {/* Tracking Section */}
            <div className="space-y-1">
              <div className={cn(
                "flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground",
                isSidebarCollapsed && "justify-center px-2"
              )}>
                <MapPin className={cn("h-4 w-4", isSidebarCollapsed ? "mx-auto" : "")} />
                {!isSidebarCollapsed && <span>Tracking</span>}
              </div>
              <div className="ml-4 space-y-1">
                <NavItem href="/dashboard/field-force" icon={MapPin} label="Field Force" />
                <NavItem href="/dashboard/attendance" icon={CalendarCheck} label="Attendance" />
                <NavItem href="/dashboard/leave-requests" icon={Calendar} label="Leave Requests" />
                <NavItem href="/dashboard/announcements" icon={BellRing} label="Announcements" />
                <NavItem href="/dashboard/expenses" icon={FileSpreadsheet} label="Expenses" />
                <NavItem href="/dashboard/issues" icon={AlertCircle} label="Issues" />
              </div>
            </div>
            
            <Separator className="my-4" />
            
            {/* Gamification Section */}
            <div className="space-y-1">
              <div className={cn(
                "flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground",
                isSidebarCollapsed && "justify-center px-2"
              )}>
                <Trophy className={cn("h-4 w-4", isSidebarCollapsed ? "mx-auto" : "")} />
                {!isSidebarCollapsed && <span>Gamification</span>}
              </div>
              <div className="ml-4 space-y-1">
                <NavItem href="/dashboard/gamification/points" icon={Target} label="Points" />
                <NavItem href="/dashboard/gamification/goals" icon={Award} label="Goals" />
                <NavItem href="/dashboard/gamification/leaderboard" icon={BarChart3} label="Leaderboard" />
              </div>
            </div>
            
            <Separator className="my-4" />
            
            <NavItem href="/dashboard/settings" icon={Settings} label="Settings" />
          </nav>
          
          {/* Profile Section */}
          <div className="p-2 border-t border-border">
            {adminProfile && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button 
                    className={cn(
                      "flex items-center justify-center w-full p-2 rounded-lg hover:bg-accent transition-all",
                      !isSidebarCollapsed && "justify-start gap-3"
                    )}
                  >
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
                      {adminProfile.avatar_url ? (
                        <img src={adminProfile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-bold">
                          {adminProfile.fullname
                            ? adminProfile.fullname.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
                            : "A"}
                        </span>
                      )}
                    </div>
                    {!isSidebarCollapsed && (
                      <span className="font-medium text-sm truncate">
                        {adminProfile.fullname ? adminProfile.fullname.split(" ")[0] : "Admin"}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem asChild>
                    <SignOutButton className="flex items-center gap-2 w-full text-red-500 hover:text-red-600">
                      <LogOut size={16} />
                      <span>Sign Out</span>
                    </SignOutButton>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 h-14 flex items-center px-4">
            <h1 className="text-lg font-semibold">
              {               pathname === "/dashboard" ? "Dashboard" : 
               pathname?.startsWith("/dashboard/salespeople") ? "Sales Team" :
               pathname?.startsWith("/dashboard/orders") ? "Orders" :
               pathname?.startsWith("/dashboard/stores") ? "Stores" :
               pathname?.startsWith("/dashboard/inventory") ? "Inventory" :
               pathname?.startsWith("/dashboard/products") ? "Products" :
               pathname?.startsWith("/dashboard/visits") ? "Visits" :
               pathname?.startsWith("/dashboard/payment-analysis") ? "Payment Analysis" :
               pathname?.startsWith("/dashboard/analytics") ? "Insider Information" :
               pathname?.startsWith("/dashboard/field-force") ? "Field Force" :
               pathname?.startsWith("/dashboard/attendance") ? "Attendance Records" :
               pathname?.startsWith("/dashboard/leave-requests") ? "Leave Requests" :
               pathname?.startsWith("/dashboard/announcements") ? "Announcements" :
               pathname?.startsWith("/dashboard/expenses") ? "Expenses" :
               pathname?.startsWith("/dashboard/issues") ? "Issues" :
               pathname?.startsWith("/dashboard/settings") ? "Settings" : "Dashboard"}
            </h1>
          </header>
          <main className="flex-1 overflow-auto p-6">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
} 