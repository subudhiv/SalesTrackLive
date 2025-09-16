"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  BarChart3, 
  RefreshCw, 
  Trophy,
  Crown,
  Star,
  Award,
  Medal,
  Calendar,
  Filter
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface LeaderboardEntry {
  merchandiser_id: string;
  merchandiser_name: string;
  total_points: number;
  performance_level: string;
  days_active: number;
  profiles?: {
    id: string;
    fullname: string;
    email: string;
  };
}

const PERFORMANCE_LEVELS = {
  no_medal: { label: 'No Medal', icon: Award, color: 'text-gray-400', bgColor: 'bg-gray-50' },
  bronze: { label: 'Bronze', icon: Medal, color: 'text-amber-600', bgColor: 'bg-amber-100' },
  silver: { label: 'Silver', icon: Star, color: 'text-gray-600', bgColor: 'bg-gray-100' },
  gold: { label: 'Gold', icon: Crown, color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  platinum: { label: 'Platinum', icon: Trophy, color: 'text-purple-600', bgColor: 'bg-purple-100' }
};

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [dailyBreakdown, setDailyBreakdown] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pointConfig, setPointConfig] = useState({
    bronze_threshold: 0,
    silver_threshold: 500,
    gold_threshold: 1000,
    platinum_threshold: 2000
  });
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchPointConfig = async () => {
    try {
      if (!user?.id) return;
      
      const { data, error } = await supabaseClient
        .from('point_configuration')
        .select('bronze_threshold, silver_threshold, gold_threshold, platinum_threshold')
        .eq('admin_id', user.id)
        .eq('is_active', true)
        .single();
      
      if (error) {
        console.error('Error fetching point config:', error);
        return;
      }
      
      if (data) {
        setPointConfig({
          bronze_threshold: data.bronze_threshold,
          silver_threshold: data.silver_threshold,
          gold_threshold: data.gold_threshold,
          platinum_threshold: data.platinum_threshold
        });
      }
    } catch (error) {
      console.error('Error in fetchPointConfig:', error);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      if (!user?.id || !startDate || !endDate) return;
      
      // Get raw data from leaderboard table for the selected date range
      const { data, error } = await supabaseClient
        .from('merchandiser_leaderboard')
        .select(`
          merchandiser_id,
          total_points,
          performance_level,
          period_start,
          period_end,
          profiles:merchandiser_id (
            id,
            fullname,
            email
          )
        `)
        .eq('admin_id', user.id)
        .eq('period_type', 'daily')
        .gte('period_start', startDate)
        .lte('period_start', endDate)
        .order('period_start', { ascending: true });
      
      if (error) {
        console.error('Error fetching leaderboard:', error);
        toast({
          title: "Error",
          description: "Failed to fetch leaderboard data",
          variant: "destructive"
        });
        return;
      }
      
      // Group by merchandiser and accumulate points
      const merchandiserMap = new Map();
      
      (data || []).forEach((entry) => {
        const merchandiserId = entry.merchandiser_id;
        const profile = Array.isArray(entry.profiles) ? entry.profiles[0] : entry.profiles;
        
        if (!merchandiserMap.has(merchandiserId)) {
          merchandiserMap.set(merchandiserId, {
            merchandiser_id: merchandiserId,
            merchandiser_name: profile?.fullname || 'Unknown',
            total_points: 0,
            performance_level: 'no_medal',
            days_active: 0,
            profiles: profile
          });
        }
        
        const existing = merchandiserMap.get(merchandiserId);
        existing.total_points += entry.total_points || 0;
        existing.days_active += 1;
        
        // Update performance level based on accumulated points using admin-configured thresholds
        if (existing.total_points >= pointConfig.platinum_threshold) {
          existing.performance_level = 'platinum';
        } else if (existing.total_points >= pointConfig.gold_threshold) {
          existing.performance_level = 'gold';
        } else if (existing.total_points >= pointConfig.silver_threshold) {
          existing.performance_level = 'silver';
        } else if (existing.total_points >= pointConfig.bronze_threshold) {
          existing.performance_level = 'bronze';
        } else {
          existing.performance_level = 'no_medal';
        }
      });
      
      // Convert to array and sort by total points
      const accumulatedData = Array.from(merchandiserMap.values())
        .sort((a, b) => b.total_points - a.total_points);
      
      // Store raw daily data for breakdown
      setDailyBreakdown(data || []);
      setLeaderboard(accumulatedData);
    } catch (error) {
      console.error('Error in fetchLeaderboard:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };


  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-gray-400" />;
    if (rank === 3) return <Award className="h-5 w-5 text-amber-600" />;
    return <span className="text-lg font-bold text-muted-foreground">#{rank}</span>;
  };

  const getPerformanceLevelInfo = (level: string) => {
    return PERFORMANCE_LEVELS[level as keyof typeof PERFORMANCE_LEVELS] || PERFORMANCE_LEVELS.bronze;
  };

  // Initialize dates and fetch point config when component mounts
  useEffect(() => {
    if (user && !startDate && !endDate) {
      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
      
      setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
      setEndDate(today.toISOString().split('T')[0]);
    }
  }, [user, startDate, endDate]);

  // Fetch point configuration when user is available
  useEffect(() => {
    if (user) {
      fetchPointConfig();
    }
  }, [user]);

  useEffect(() => {
    if (user && startDate && endDate) {
      fetchLeaderboard();
    }
  }, [user, startDate, endDate, pointConfig]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Leaderboard</h1>
          <p className="text-muted-foreground">View accumulated points for merchandisers in selected date range</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchLeaderboard} disabled={!startDate || !endDate}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Date Range Picker */}
      <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Select Date Range
            </CardTitle>
            <CardDescription>Choose the period to view accumulated points</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </MagicCard>

      {/* Top Performer - Only the Best */}
      {leaderboard.length > 0 && (
        <div className="flex justify-center">
          <div className="max-w-md w-full">
            {(() => {
              const bestPerformer = leaderboard[0]; // Only the #1 performer
              const levelInfo = getPerformanceLevelInfo(bestPerformer.performance_level);
              const LevelIcon = levelInfo.icon;
              
              return (
                <Card className="relative overflow-hidden transition-all duration-300 hover:shadow-lg ring-2 ring-yellow-500 bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20">
                  {/* Rank indicator */}
                  <div className="absolute top-4 right-4">
                    {getRankIcon(1)}
                  </div>
                  
                  <CardHeader className="text-center pb-4 pt-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4">
                      {bestPerformer.merchandiser_name.charAt(0).toUpperCase()}
                    </div>
                    <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
                      {bestPerformer.merchandiser_name}
                    </CardTitle>
                    <CardDescription className="text-slate-600 dark:text-slate-400 truncate">
                      {bestPerformer.profiles?.email || 'No email'}
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="text-center pt-0 pb-6">
                    <div className="space-y-4">
                      <div className="text-4xl font-bold text-slate-900 dark:text-slate-100">
                        {bestPerformer.total_points.toLocaleString()}
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-400">points</div>
                      
                      <Badge className={`${levelInfo.bgColor} ${levelInfo.color} text-sm px-4 py-2`}>
                        <LevelIcon className="h-4 w-4 mr-2" />
                        {levelInfo.label}
                      </Badge>
                      
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Active for {bestPerformer.days_active} days
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })()}
          </div>
        </div>
      )}

      {/* Individual Date Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Daily Points Breakdown
          </CardTitle>
          <CardDescription>
            Day-by-day points earned by each merchandiser from {startDate} to {endDate}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {leaderboard.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
              <p className="text-muted-foreground">
                No daily breakdown available for the selected date range.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {leaderboard.map((entry, index) => (
                <div key={entry.merchandiser_id} className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
                  {/* Header with merchandiser info and total */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {entry.merchandiser_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-xl text-slate-900 dark:text-slate-100">{entry.merchandiser_name}</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{entry.profiles?.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                        {entry.total_points.toLocaleString()} pts
                      </div>
                      <Badge className={`${getPerformanceLevelInfo(entry.performance_level).bgColor} ${getPerformanceLevelInfo(entry.performance_level).color} text-sm px-3 py-1`}>
                        {getPerformanceLevelInfo(entry.performance_level).label}
                      </Badge>
                    </div>
                  </div>
                  
                  {/* Daily breakdown cards */}
                  <div className="mb-4">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Daily Points Breakdown
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                      {dailyBreakdown
                        .filter(day => day.merchandiser_id === entry.merchandiser_id)
                        .sort((a, b) => new Date(b.period_start).getTime() - new Date(a.period_start).getTime())
                        .map((day, dayIndex) => (
                          <div key={dayIndex} className="bg-white dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                              {new Date(day.period_start).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric' 
                              })}
                            </div>
                            <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                              {day.total_points}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              pts
                            </div>
                            <div className="mt-2">
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${
                                  day.performance_level === 'no_medal' 
                                    ? 'border-slate-300 text-slate-500' 
                                    : 'border-amber-300 text-amber-600'
                                }`}
                              >
                                {day.performance_level === 'no_medal' ? 'No Medal' : day.performance_level}
                              </Badge>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                  
                  {/* Summary stats */}
                  <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                    <span className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Active for {entry.days_active} days in selected period
                    </span>
                    <span className="flex items-center gap-2">
                      <Trophy className="h-4 w-4" />
                      Rank #{index + 1}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full Leaderboard Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Accumulated Points Leaderboard
          </CardTitle>
          <CardDescription>
            Total points accumulated by each merchandiser from {startDate} to {endDate}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {leaderboard.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
              <p className="text-muted-foreground">
                No leaderboard data available for the selected date range. Please select a different date range.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Rank</TableHead>
                    <TableHead className="min-w-[150px]">Merchandiser</TableHead>
                    <TableHead className="min-w-[200px]">Email</TableHead>
                    <TableHead className="w-24 text-right">Total Points</TableHead>
                    <TableHead className="w-32">Level</TableHead>
                    <TableHead className="w-24 text-right">Days Active</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leaderboard.map((entry, index) => {
                    const levelInfo = getPerformanceLevelInfo(entry.performance_level);
                    const LevelIcon = levelInfo.icon;
                    
                    return (
                      <TableRow key={entry.merchandiser_id}>
                        <TableCell>
                          <div className="flex items-center justify-center">
                            {getRankIcon(index + 1)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium truncate">
                            {entry.merchandiser_name}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <div className="truncate">
                            {entry.profiles?.email || 'No email'}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-bold text-primary">
                          {entry.total_points.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge className={`${levelInfo.bgColor} ${levelInfo.color} text-xs`}>
                            <LevelIcon className="h-3 w-3 mr-1" />
                            {levelInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {entry.days_active} days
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

      {/* Performance Statistics */}
      {leaderboard.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                Total Participants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">{leaderboard.length}</div>
              <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">Active merchandisers</div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-green-700 dark:text-green-300 flex items-center gap-2">
                <Star className="h-4 w-4" />
                Highest Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900 dark:text-green-100">
                {Math.max(...leaderboard.map(e => e.total_points)).toLocaleString()}
              </div>
              <div className="text-xs text-green-600 dark:text-green-400 mt-1">points achieved</div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Average Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">
                {Math.round(leaderboard.reduce((sum, e) => sum + e.total_points, 0) / leaderboard.length).toLocaleString()}
              </div>
              <div className="text-xs text-purple-600 dark:text-purple-400 mt-1">points per person</div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 border-amber-200 dark:border-amber-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <Award className="h-4 w-4" />
                Medal Holders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-900 dark:text-amber-100">
                {leaderboard.filter(e => e.performance_level !== 'no_medal').length}
              </div>
              <div className="text-xs text-amber-600 dark:text-amber-400 mt-1">earned medals</div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
