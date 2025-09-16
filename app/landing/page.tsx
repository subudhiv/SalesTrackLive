"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ElectricBorder from "@/components/ElectricBorder";
import { 
  LayoutDashboard, 
  Users, 
  ShoppingCart, 
  Store, 
  Package, 
  Briefcase, 
  ClipboardList, 
  CreditCard, 
  LineChart, 
  MapPin, 
  CalendarCheck, 
  Calendar, 
  BellRing, 
  FileSpreadsheet, 
  AlertCircle, 
  Settings,
  ArrowRight,
  CheckCircle,
  Star,
  Zap,
  Shield,
  Smartphone,
  Globe,
  BarChart3,
  TrendingUp,
  Users2,
  Building2,
  Truck,
  Target,
  Award,
  Play,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  ExternalLink,
  Clock,
} from "lucide-react";

// Hero section stats animation
const CountUpAnimation = ({ target, suffix = "" }: { target: string; suffix?: string }) => {
  const [count, setCount] = useState(0);
  const countRef = useRef(0);
  const startTimeRef = useRef<number | null>(null);
  
  useEffect(() => {
    // Parse the target value
    const targetValue = parseInt(target.replace(/\D/g, ''));
    
    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const progress = timestamp - startTimeRef.current;
      const progressRatio = Math.min(progress / 2000, 1);
      
      // Easing function for smoother animation
      const easeOutQuad = (t: number) => t * (2 - t);
      const easedProgress = easeOutQuad(progressRatio);
      
      const nextCount = Math.floor(easedProgress * targetValue);
      
      if (nextCount !== countRef.current) {
        countRef.current = nextCount;
        setCount(nextCount);
      }
      
      if (progressRatio < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(targetValue);
      }
    };
    
    requestAnimationFrame(animate);
    
    return () => {
      startTimeRef.current = null;
    };
  }, [target]);
  
  return <>{count.toLocaleString()}{suffix}</>;
};

export default function LandingPage() {
  const router = useRouter();
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [animationTriggered, setAnimationTriggered] = useState(false);
  const statsRef = useRef<HTMLElement | null>(null);
  
  // Handle scroll for sticky header effects
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      setHasScrolled(scrollPosition > 10);
      
      // Check if stats section is in view to trigger animation
      if (statsRef.current) {
        const rect = statsRef.current.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          setAnimationTriggered(true);
        }
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const features = [
    {
      icon: LayoutDashboard,
      title: "Dashboard Analytics",
      description: "Comprehensive overview of sales performance, revenue trends, and key metrics in real-time.",
      color: "text-blue-600"
    },
    {
      icon: Users,
      title: "Sales Team Management",
      description: "Manage your salespeople, track performance, and assign territories efficiently.",
      color: "text-green-600"
    },
    {
      icon: ShoppingCart,
      title: "Order Management",
      description: "Streamline order processing, track status, and manage customer relationships.",
      color: "text-purple-600"
    },
    {
      icon: Store,
      title: "Store Management",
      description: "Manage store locations, inventory, and track store performance metrics.",
      color: "text-orange-600"
    },
    {
      icon: Package,
      title: "Inventory Control",
      description: "Real-time inventory tracking, stock alerts, and automated reorder management.",
      color: "text-red-600"
    },
    {
      icon: Briefcase,
      title: "Product Catalog",
      description: "Comprehensive product management with pricing, categories, and performance tracking.",
      color: "text-indigo-600"
    },
    {
      icon: ClipboardList,
      title: "Visit Tracking",
      description: "Track field visits, store check-ins, and maintain detailed visit reports.",
      color: "text-pink-600"
    },
    {
      icon: CreditCard,
      title: "Payment Analysis",
      description: "Advanced payment tracking, revenue analysis, and financial reporting.",
      color: "text-emerald-600"
    },
    {
      icon: LineChart,
      title: "Business Analytics",
      description: "Deep insights into market trends, consumer behavior, and sales performance.",
      color: "text-cyan-600"
    },
    {
      icon: MapPin,
      title: "Field Force Tracking",
      description: "Real-time location tracking, route optimization, and field team management.",
      color: "text-yellow-600"
    },
    {
      icon: CalendarCheck,
      title: "Attendance Management",
      description: "Track team attendance, working hours, and generate attendance reports.",
      color: "text-teal-600"
    },
    {
      icon: BellRing,
      title: "Announcements",
      description: "Internal communication system for team updates and important notifications.",
      color: "text-rose-600"
    }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Sales Manager",
      company: "TechCorp Solutions",
              content: "SalesTrackLive has transformed our sales operations. The real-time tracking and analytics have increased our team's productivity by 40% and enabled us to make data-driven decisions that have significantly boosted our revenue.",
      rating: 5,
      image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?ixlib=rb-1.2.1&auto=format&fit=crop&w=200&q=80"
    },
    {
      name: "Michael Chen",
      role: "Operations Director",
      company: "Global Retail Inc",
      content: "The inventory management and field force tracking features are game-changers. We've reduced stockouts by 60% and improved field team efficiency by 35%. I can't imagine managing our operations without SalesTrackLive now.",
      rating: 5,
      image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-1.2.1&auto=format&fit=crop&w=200&q=80"
    },
    {
      name: "Priya Patel",
      role: "Business Owner",
      company: "Patel Enterprises",
      content: "Easy to use, powerful features, and excellent support. SalesTrackLive has streamlined our entire sales process. The mobile app ensures my team stays connected even in remote areas with poor connectivity. Worth every penny!",
      rating: 5,
      image: "https://images.unsplash.com/photo-1619055236858-de8ef79e4a74?ixlib=rb-1.2.1&auto=format&fit=crop&w=200&q=80"
    }
  ];

  const stats = [
    { number: "35", label: "Productivity Increase", icon: TrendingUp, suffix: "%" },
    { number: "60", label: "Stockout Reduction", icon: Package, suffix: "%" },
    { number: "8", label: "Real-time Tracking", icon: MapPin, suffix: " hrs/day" },
    { number: "24", label: "Response Time", icon: Clock, suffix: " mins" }
  ];

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  return (
    <div className="min-h-screen overflow-hidden">
      {/* Navigation - with smooth scroll effect and mobile menu */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${hasScrolled ? 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-sm' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 text-transparent bg-clip-text">SalesTrackLive</h1>
              </div>
              
              {/* Desktop Nav Links */}
              <div className="hidden md:flex ml-10 space-x-8">
                <a href="#features" className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Features</a>
                <a href="#benefits" className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Benefits</a>
                <a href="#testimonials" className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Testimonials</a>
                <a href="#pricing" className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Pricing</a>
              </div>
            </div>
            
            {/* Desktop CTA Buttons */}
            <div className="hidden md:flex items-center space-x-4">
              <Button variant="ghost" onClick={() => router.push('/auth')} className="text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400">
                Sign In
              </Button>
              <Button onClick={() => router.push('/auth')} className="bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg transition-all">
                Get Started
              </Button>
            </div>
            
            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <Button variant="ghost" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </Button>
            </div>
          </div>
        </div>
        
        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white dark:bg-slate-900 shadow-lg">
              <a href="#features" className="block px-3 py-2 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md" onClick={() => setIsMenuOpen(false)}>Features</a>
              <a href="#benefits" className="block px-3 py-2 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md" onClick={() => setIsMenuOpen(false)}>Benefits</a>
              <a href="#testimonials" className="block px-3 py-2 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md" onClick={() => setIsMenuOpen(false)}>Testimonials</a>
              <a href="#pricing" className="block px-3 py-2 text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md" onClick={() => setIsMenuOpen(false)}>Pricing</a>
              <div className="pt-4 flex flex-col space-y-2">
                <Button variant="outline" onClick={() => router.push('/auth')}>
                  Sign In
                </Button>
                <Button onClick={() => router.push('/auth')} className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                  Get Started
                </Button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section - with animated elements and clearer value proposition */}
      <section className="relative pt-20 md:pt-32 pb-20 overflow-hidden">
        {/* Background Gradient Effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800 -z-10"></div>
        
        {/* Animated Background Elements */}
        <div className="absolute inset-0 -z-5">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-1/4 right-1/3 w-64 h-64 bg-pink-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="flex-1 text-center lg:text-left max-w-2xl mx-auto lg:mx-0">
              <div className="flex items-center justify-center lg:justify-start mb-6 animate-fade-in-up">
                <Badge variant="secondary" className="px-4 py-1.5 text-sm font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full">
                  <Zap className="w-4 h-4 mr-2" />
                  #1 Sales Force Management Platform
                </Badge>
              </div>
              
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight animate-fade-in-up animation-delay-150">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                  Supercharge
                </span>
                <br className="hidden sm:block" /> Your Field Sales Team
              </h1>
              
              <p className="mt-6 text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 animate-fade-in-up animation-delay-300">
                Get real-time location tracking, powerful analytics, and complete sales management. Boost productivity by 35% and increase revenue visibility across your entire operation.
              </p>
              
              <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fade-in-up animation-delay-450">
                <Button 
                  size="lg" 
                  onClick={() => router.push('/auth')} 
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-6 text-lg shadow-xl hover:shadow-2xl transition-all duration-300 rounded-full"
                >
                  Start Your Free Trial
                  <ArrowRight className="ml-2 h-5 w-5 animate-bounce-x" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="text-lg px-8 py-6 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-300 rounded-full"
                >
                  <Play className="mr-2 h-5 w-5" />
                  Watch Demo
                </Button>
              </div>
              
              <div className="mt-10 flex items-center justify-center lg:justify-start space-x-6 animate-fade-in-up animation-delay-600">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">TB</div>
                  <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-white text-xs font-bold">MC</div>
                  <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white text-xs font-bold">SP</div>
                  <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center text-white text-xs font-bold">+5</div>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Trusted by <span className="font-medium text-slate-700 dark:text-slate-300">500+ businesses</span> globally
                </p>
              </div>
            </div>
            
            {/* Hero Image/Animation */}
            <div className="flex-1 w-full max-w-lg animate-fade-in-up animation-delay-300">
              <ElectricBorder color="#8B5CF6" speed={1.0} chaos={0.8} thickness={3}>
                <div className="relative bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-2xl shadow-2xl transform hover:scale-105 transition-all duration-500 hover:shadow-blue-500/25">
                  <div className="bg-white dark:bg-slate-900 rounded-xl overflow-hidden">
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center">
                      <div className="flex space-x-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      </div>
                      <div className="ml-3 text-xs text-slate-400">SalesTrackLive Dashboard</div>
                    </div>
                    </div>
                  </div>
                  <div className="relative">
                    {/* Placeholder for Dashboard Image */}
                    <div className="w-full aspect-video bg-slate-100 dark:bg-slate-800 p-4 flex items-center justify-center">
                      <div className="text-center">
                        <MapPin className="mx-auto h-10 w-10 text-blue-500 mb-2" />
                        <div className="text-sm font-medium text-slate-900 dark:text-white">Interactive Field Force Map</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Showing 8 active team members</div>
                      </div>
                    </div>
                    
                    {/* Floating Analytics Card */}
                    <div className="absolute -bottom-5 -right-5 bg-white dark:bg-slate-800 shadow-lg rounded-lg p-3 w-36 animate-float">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Today's Sales</div>
                        <TrendingUp className="h-4 w-4 text-green-500" />
                      </div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white">$12,384</div>
                      <div className="text-xs text-green-500">+18% vs yesterday</div>
                    </div>
                    
                    {/* Floating Location Card */}
                    <div className="absolute -top-5 -left-5 bg-white dark:bg-slate-800 shadow-lg rounded-lg p-3 animate-float animation-delay-1000">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                          <MapPin className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <div className="text-xs font-medium text-slate-900 dark:text-white">8 Active Reps</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">Live Tracking</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </ElectricBorder>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section - with animated counters and visual impact */}
      <section ref={statsRef} className="py-16 bg-white dark:bg-slate-800 relative overflow-hidden">
        {/* Background Decoration */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-blue-50/50 to-transparent dark:from-blue-900/10 dark:to-transparent"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100 dark:bg-blue-900/20 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-100 dark:bg-purple-900/20 rounded-full translate-y-1/2 -translate-x-1/2"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
              Proven Results That Drive Growth
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-300 max-w-3xl mx-auto">
              See the measurable impact SalesTrackLive delivers for sales teams and field operations
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            {stats.map((stat, index) => (
              <div key={index} className="text-center transform hover:-translate-y-2 transition-all duration-300">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 dark:from-blue-500/20 dark:to-purple-500/20 flex items-center justify-center">
                  <stat.icon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 text-transparent bg-clip-text">
                  {animationTriggered ? <CountUpAnimation target={stat.number} suffix={stat.suffix} /> : "0+"}
                </div>
                <div className="text-slate-600 dark:text-slate-300 mt-2 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
          
          {/* Client Logos */}
          <div className="mt-16">
            <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-6">TRUSTED BY LEADING COMPANIES</p>
            <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
              <div className="h-8 opacity-60 hover:opacity-100 transition-opacity">
                <div className="text-slate-400 font-medium">ACME Corp</div>
              </div>
              <div className="h-8 opacity-60 hover:opacity-100 transition-opacity">
                <div className="text-slate-400 font-medium">TechGiant</div>
              </div>
              <div className="h-8 opacity-60 hover:opacity-100 transition-opacity">
                <div className="text-slate-400 font-medium">GlobalRetail</div>
              </div>
              <div className="h-8 opacity-60 hover:opacity-100 transition-opacity">
                <div className="text-slate-400 font-medium">MegaTrade</div>
              </div>
              <div className="h-8 opacity-60 hover:opacity-100 transition-opacity">
                <div className="text-slate-400 font-medium">FutureTech</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section - with modern grid and hover effects */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <Badge variant="outline" className="mb-4 px-3 py-1 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400">
              Powerful Features
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">
              Everything You Need to <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">Succeed</span>
            </h2>
            <p className="text-xl text-slate-600 dark:text-slate-300">
              From field force tracking to advanced analytics, SalesTrackLive provides all the tools 
              you need to manage your sales operations effectively.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="border-none bg-white dark:bg-slate-800 shadow-lg hover:shadow-xl dark:shadow-slate-700/10 transition-all duration-300 transform hover:-translate-y-1"
              >
                <CardHeader>
                  <div className="flex items-center space-x-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br from-${feature.color.split('-')[1]}-100 to-${feature.color.split('-')[1]}-50 dark:from-${feature.color.split('-')[1]}-900/30 dark:to-${feature.color.split('-')[1]}-800/20 flex items-center justify-center`}>
                      <feature.icon className={`w-6 h-6 ${feature.color}`} />
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base text-slate-600 dark:text-slate-300">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="mt-16 text-center">
            <Button 
              size="lg"
              onClick={() => router.push('/auth')}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg transition-all"
            >
              Explore All Features
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Key Benefits Section */}
      <section id="benefits" className="py-20 bg-white dark:bg-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-6">
                Why Choose SalesTrackLive?
              </h2>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0 mt-1">
                    <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">Real-time Tracking</h3>
                    <p className="text-slate-600 dark:text-slate-300">Monitor your field team's location and activities in real-time.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0 mt-1">
                    <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">Advanced Analytics</h3>
                    <p className="text-slate-600 dark:text-slate-300">Get deep insights into your sales performance and market trends.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center flex-shrink-0 mt-1">
                    <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">Secure & Reliable</h3>
                    <p className="text-slate-600 dark:text-slate-300">Enterprise-grade security with 99.9% uptime guarantee.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center flex-shrink-0 mt-1">
                    <Smartphone className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">Mobile Ready</h3>
                    <p className="text-slate-600 dark:text-slate-300">Access your data anywhere with our mobile-optimized platform.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
                <h3 className="text-2xl font-bold mb-4">Dashboard Preview</h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                    <span>Live Location Tracking</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                    <span>Sales Analytics</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-purple-400 rounded-full"></div>
                    <span>Inventory Management</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                    <span>Field Force Management</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section - with modern card design and animation */}
      <section id="testimonials" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-slate-900 dark:to-slate-800 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-200 dark:bg-blue-900/20 rounded-full opacity-20 mix-blend-multiply blur-3xl"></div>
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-purple-200 dark:bg-purple-900/20 rounded-full opacity-20 mix-blend-multiply blur-3xl"></div>
          <div className="absolute top-1/3 left-1/2 w-64 h-64 bg-pink-200 dark:bg-pink-900/20 rounded-full opacity-20 mix-blend-multiply blur-2xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4 px-3 py-1 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400">
              Testimonials
            </Badge>
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">
              Trusted by Sales Teams <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">Worldwide</span>
            </h2>
            <p className="text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto">
              See what our customers have to say about how SalesTrackLive has transformed their sales operations
            </p>
          </div>
          
          <div className="relative px-4 md:px-12 max-w-5xl mx-auto">
            {/* Testimonial Cards Slider */}
            <div className="overflow-hidden">
              <div 
                className="flex transition-transform duration-500 ease-in-out" 
                style={{ transform: `translateX(-${currentTestimonial * 100}%)` }}
              >
                {testimonials.map((testimonial, index) => (
                  <div 
                    key={index} 
                    className="min-w-full px-4"
                  >
                    <Card className="border-none shadow-xl dark:shadow-slate-700/10 overflow-visible">
                      <CardContent className="p-8 md:p-12">
                        <div className="absolute -top-10 left-10">
                          <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-lg">
                            <div className="w-full h-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 text-xl font-bold">
                              {testimonial.name.split(' ').map(name => name[0]).join('')}
                            </div>
                          </div>
                        </div>
                        
                        <div className="mb-6 flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-xl text-slate-900 dark:text-white">
                              {testimonial.name}
                            </h3>
                            <p className="text-slate-600 dark:text-slate-400">
                              {testimonial.role} at {testimonial.company}
                            </p>
                          </div>
                          <div className="flex items-center">
                            {[...Array(testimonial.rating)].map((_, i) => (
                              <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                            ))}
                          </div>
                        </div>
                        
                        <blockquote className="text-xl text-slate-700 dark:text-slate-200 italic relative">
                          <span className="absolute -top-4 -left-2 text-5xl text-blue-200 dark:text-blue-800">"</span>
                          <p className="relative z-10 leading-relaxed">{testimonial.content}</p>
                          <span className="absolute -bottom-10 -right-2 text-5xl text-blue-200 dark:text-blue-800">"</span>
                        </blockquote>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Navigation Controls */}
            <div className="flex justify-between items-center mt-12">
              <Button
                variant="outline"
                size="icon"
                onClick={prevTestimonial}
                className="rounded-full border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/30"
              >
                <ChevronLeft className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </Button>
              
              <div className="flex space-x-3">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentTestimonial(index)}
                    className={`w-3 h-3 rounded-full transition-all ${
                      index === currentTestimonial
                        ? 'bg-blue-600 dark:bg-blue-400 w-6'
                        : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    aria-label={`Go to testimonial ${index + 1}`}
                  />
                ))}
              </div>
              
              <Button
                variant="outline"
                size="icon"
                onClick={nextTestimonial}
                className="rounded-full border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/30"
              >
                <ChevronRight className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - with gradient background and floating elements */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600 relative overflow-hidden">
        {/* Floating geometric shapes for visual appeal */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-white rounded-full opacity-10"></div>
          <div className="absolute top-1/4 right-10 w-64 h-64 bg-white rounded-full opacity-5"></div>
          <div className="absolute -bottom-32 left-1/3 w-80 h-80 bg-white rounded-full opacity-5"></div>
          <div className="absolute top-20 left-1/2 w-6 h-6 bg-white rounded-full opacity-20"></div>
          <div className="absolute bottom-32 right-1/4 w-8 h-8 bg-white rounded-full opacity-20"></div>
          <div className="absolute top-1/3 left-1/4 w-4 h-4 bg-white rounded-full opacity-20"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-3xl mx-auto text-center">
            <Badge className="mb-6 bg-white/20 text-white hover:bg-white/30 border-none">
              Get Started Today
            </Badge>
            
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
              Ready to Transform Your Sales Operations?
            </h2>
            
            <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
              Join thousands of sales teams who have already improved their productivity 
                              and revenue with SalesTrackLive. Start your 14-day free trial today.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="bg-white text-blue-600 hover:bg-blue-50 text-lg px-8 py-6 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300"
                onClick={() => router.push('/auth')}
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="text-lg px-8 py-6 border-white text-white hover:bg-white/20 rounded-full transition-all duration-300"
              >
                Schedule a Demo
              </Button>
            </div>
            
            <div className="mt-10 flex items-center justify-center space-x-8 text-white/80">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                <span>14-day free trial</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 mr-2" />
                <span>Cancel anytime</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer - with modern layout and better organization */}
      <footer className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 md:gap-8">
            <div className="lg:col-span-2">
              <div className="flex items-center">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 text-transparent bg-clip-text">SalesTrackLive</h3>
                <Badge className="ml-3 bg-blue-500/20 text-blue-300 hover:bg-blue-500/30">v1.4.2</Badge>
              </div>
              <p className="text-slate-400 mt-4 max-w-md">
                Empowering sales teams with intelligent management solutions. Track your field force, manage inventory, and drive data-informed decisions.
              </p>
              <div className="mt-6 flex space-x-4">
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-800">
                  <svg className="h-5 w-5 text-slate-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd" />
                  </svg>
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-800">
                  <svg className="h-5 w-5 text-slate-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                  </svg>
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-800">
                  <svg className="h-5 w-5 text-slate-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                  </svg>
                </Button>
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-800">
                  <svg className="h-5 w-5 text-slate-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c5.51 0 10-4.48 10-10S17.51 2 12 2zm6.605 4.61a8.502 8.502 0 011.93 5.314c-.281-.054-3.101-.629-5.943-.271-.065-.141-.12-.293-.184-.445a25.416 25.416 0 00-.564-1.236c3.145-1.28 4.577-3.124 4.761-3.362zM12 3.475c2.17 0 4.154.813 5.662 2.148-.152.216-1.443 1.941-4.48 3.08-1.399-2.57-2.95-4.675-3.189-5A8.687 8.687 0 0112 3.475zm-3.633.803a53.896 53.896 0 013.167 4.935c-3.992 1.063-7.517 1.04-7.896 1.04a8.581 8.581 0 014.729-5.975zM3.453 12.01v-.26c.37.01 4.512.065 8.775-1.215.25.477.477.965.694 1.453-.109.033-.228.065-.336.098-4.404 1.42-6.747 5.303-6.942 5.629a8.522 8.522 0 01-2.19-5.705zM12 20.547a8.482 8.482 0 01-5.239-1.8c.152-.315 1.888-3.656 6.703-5.337.022-.01.033-.01.054-.022a35.318 35.318 0 011.823 6.475 8.4 8.4 0 01-3.341.684zm4.761-1.465c-.086-.52-.542-3.015-1.659-6.084 2.679-.423 5.022.271 5.314.369a8.468 8.468 0 01-3.655 5.715z" clipRule="evenodd" />
                  </svg>
                </Button>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold text-lg mb-4 text-white">Product</h4>
              <ul className="space-y-3 text-slate-400">
                <li><Link href="#features" className="hover:text-blue-400 transition-colors">Features</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Pricing</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Integrations</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">API</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Mobile App</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-lg mb-4 text-white">Company</h4>
              <ul className="space-y-3 text-slate-400">
                <li><Link href="#" className="hover:text-blue-400 transition-colors">About</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Blog</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Careers</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Contact</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Partners</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-lg mb-4 text-white">Resources</h4>
              <ul className="space-y-3 text-slate-400">
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Help Center</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Documentation</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Tutorials</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Status</Link></li>
                <li><Link href="#" className="hover:text-blue-400 transition-colors">Security</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row md:justify-between items-center text-slate-400 text-sm">
                          <p>&copy; {new Date().getFullYear()} Adishtu Tec Lab. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link href="#" className="hover:text-blue-400 transition-colors">Privacy Policy</Link>
              <Link href="#" className="hover:text-blue-400 transition-colors">Terms of Service</Link>
              <Link href="#" className="hover:text-blue-400 transition-colors">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>
      
      {/* Add these styles to the style tag in the head or in your CSS file */}
      <style jsx global>{`
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes bounceX {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(5px); }
        }
        
        @keyframes blob {
          0% { transform: scale(1) translate(0, 0); }
          33% { transform: scale(1.1) translate(20px, -20px); }
          66% { transform: scale(0.9) translate(-20px, 20px); }
          100% { transform: scale(1) translate(0, 0); }
        }
        
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
        
        .animate-fade-in-up {
          animation: fadeInUp 0.5s ease-out forwards;
          opacity: 0;
        }
        
        .animate-bounce-x {
          animation: bounceX 1s infinite;
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animation-delay-150 {
          animation-delay: 150ms;
        }
        
        .animation-delay-300 {
          animation-delay: 300ms;
        }
        
        .animation-delay-450 {
          animation-delay: 450ms;
        }
        
        .animation-delay-600 {
          animation-delay: 600ms;
        }
        
        .animation-delay-1000 {
          animation-delay: 1000ms;
        }
        
        .animation-delay-2000 {
          animation-delay: 2000ms;
        }
        
        .animation-delay-4000 {
          animation-delay: 4000ms;
        }
      `}</style>
    </div>
  );
} 