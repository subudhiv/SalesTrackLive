"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MagicCard from "@/components/MagicCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Target, 
  Save, 
  RefreshCw, 
  Trophy,
  Star,
  Award,
  Crown,
  Zap
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface PointConfiguration {
  id: string;
  admin_id: string;
  store_visit_points: number;
  order_points: number;
  new_store_points: number;
  competitor_insight_points: number;
  market_trend_points: number;
  consumer_insight_points: number;
  sales_analysis_points: number;
  attendance_points: number;
  daily_goal_points: number;
  bronze_threshold: number;
  silver_threshold: number;
  gold_threshold: number;
  platinum_threshold: number;
  sales_value_achievement_points: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function PointsPage() {
  const { user } = useAuth();
  const [pointConfig, setPointConfig] = useState<PointConfiguration | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchPointConfiguration = async () => {
    try {
      if (!user?.id) return;
      
      const { data, error } = await supabaseClient
        .from('point_configuration')
        .select('*')
        .eq('admin_id', user.id)
        .single();
      
      if (error) {
        console.error('Error fetching point configuration:', error);
        // Create default configuration if none exists
        await createDefaultConfiguration();
        return;
      }
      
      setPointConfig(data);
    } catch (error) {
      console.error('Error in fetchPointConfiguration:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createDefaultConfiguration = async () => {
    try {
      const defaultConfig = {
        admin_id: user?.id,
        store_visit_points: 10,
        order_points: 15,
        new_store_points: 25,
        competitor_insight_points: 10,
        market_trend_points: 12,
        consumer_insight_points: 12,
        sales_analysis_points: 15,
        attendance_points: 5,
        daily_goal_points: 50,
        bronze_threshold: 0,
        silver_threshold: 500,
        gold_threshold: 1000,
        platinum_threshold: 2000,
        sales_value_achievement_points: 20,
        is_active: true
      };

      const { data, error } = await supabaseClient
        .from('point_configuration')
        .insert([defaultConfig])
        .select()
        .single();

      if (error) {
        console.error('Error creating default configuration:', error);
        return;
      }

      setPointConfig(data);
    } catch (error) {
      console.error('Error in createDefaultConfiguration:', error);
    }
  };

  const updatePointConfiguration = async () => {
    if (!pointConfig || !user?.id) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabaseClient
        .from('point_configuration')
        .update({
          ...pointConfig,
          updated_at: new Date().toISOString()
        })
        .eq('id', pointConfig.id);

      if (error) {
        console.error('Error updating point configuration:', error);
        toast({
          title: "Error",
          description: "Failed to update point configuration",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Success",
        description: "Point configuration updated successfully",
      });
    } catch (error) {
      console.error('Error in updatePointConfiguration:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (field: keyof PointConfiguration, value: number | boolean) => {
    if (!pointConfig) return;
    setPointConfig({
      ...pointConfig,
      [field]: value
    });
  };

  useEffect(() => {
    if (user) {
      fetchPointConfiguration();
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading point configuration...</p>
        </div>
      </div>
    );
  }

  if (!pointConfig) {
    return (
      <div className="text-center py-8">
        <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg font-semibold mb-2">No Point Configuration Found</h3>
        <p className="text-muted-foreground mb-4">Unable to load point configuration.</p>
        <Button onClick={fetchPointConfiguration}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Points Configuration</h1>
          <p className="text-muted-foreground">Configure point values for different activities and achievement thresholds</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={pointConfig.is_active ? "default" : "secondary"}>
            {pointConfig.is_active ? "Active" : "Inactive"}
          </Badge>
          <Button onClick={updatePointConfiguration} disabled={isSaving}>
            {isSaving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Points */}
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="59, 130, 246" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Activity Points
              </CardTitle>
              <CardDescription>Points awarded for different activities</CardDescription>
            </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="store_visit_points">Store Visit</Label>
                <Input
                  id="store_visit_points"
                  type="number"
                  value={pointConfig.store_visit_points}
                  onChange={(e) => handleInputChange('store_visit_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="order_points">Order</Label>
                <Input
                  id="order_points"
                  type="number"
                  value={pointConfig.order_points}
                  onChange={(e) => handleInputChange('order_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="new_store_points">New Store</Label>
                <Input
                  id="new_store_points"
                  type="number"
                  value={pointConfig.new_store_points}
                  onChange={(e) => handleInputChange('new_store_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="attendance_points">Attendance</Label>
                <Input
                  id="attendance_points"
                  type="number"
                  value={pointConfig.attendance_points}
                  onChange={(e) => handleInputChange('attendance_points', parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
        </MagicCard>

        {/* Insight Points */}
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="34, 197, 94" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Insight Points
              </CardTitle>
              <CardDescription>Points for market insights and analysis</CardDescription>
            </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="competitor_insight_points">Competitor Insight</Label>
                <Input
                  id="competitor_insight_points"
                  type="number"
                  value={pointConfig.competitor_insight_points}
                  onChange={(e) => handleInputChange('competitor_insight_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="market_trend_points">Market Trend</Label>
                <Input
                  id="market_trend_points"
                  type="number"
                  value={pointConfig.market_trend_points}
                  onChange={(e) => handleInputChange('market_trend_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="consumer_insight_points">Consumer Insight</Label>
                <Input
                  id="consumer_insight_points"
                  type="number"
                  value={pointConfig.consumer_insight_points}
                  onChange={(e) => handleInputChange('consumer_insight_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="sales_analysis_points">Sales Analysis</Label>
                <Input
                  id="sales_analysis_points"
                  type="number"
                  value={pointConfig.sales_analysis_points}
                  onChange={(e) => handleInputChange('sales_analysis_points', parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
        </MagicCard>

        {/* Achievement Points */}
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="168, 85, 247" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Achievement Points
              </CardTitle>
              <CardDescription>Points for special achievements</CardDescription>
            </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="daily_goal_points">Daily Goal</Label>
                <Input
                  id="daily_goal_points"
                  type="number"
                  value={pointConfig.daily_goal_points}
                  onChange={(e) => handleInputChange('daily_goal_points', parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="sales_value_achievement_points">Sales Value Achievement</Label>
                <Input
                  id="sales_value_achievement_points"
                  type="number"
                  value={pointConfig.sales_value_achievement_points}
                  onChange={(e) => handleInputChange('sales_value_achievement_points', parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
        </MagicCard>

        {/* Achievement Thresholds */}
        <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Achievement Thresholds
              </CardTitle>
              <CardDescription>Point thresholds for different achievement levels</CardDescription>
            </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Star className="h-5 w-5 text-amber-500" />
                <div className="flex-1">
                  <Label htmlFor="bronze_threshold">Bronze</Label>
                  <Input
                    id="bronze_threshold"
                    type="number"
                    value={pointConfig.bronze_threshold}
                    onChange={(e) => handleInputChange('bronze_threshold', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Star className="h-5 w-5 text-gray-400" />
                <div className="flex-1">
                  <Label htmlFor="silver_threshold">Silver</Label>
                  <Input
                    id="silver_threshold"
                    type="number"
                    value={pointConfig.silver_threshold}
                    onChange={(e) => handleInputChange('silver_threshold', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Crown className="h-5 w-5 text-yellow-500" />
                <div className="flex-1">
                  <Label htmlFor="gold_threshold">Gold</Label>
                  <Input
                    id="gold_threshold"
                    type="number"
                    value={pointConfig.gold_threshold}
                    onChange={(e) => handleInputChange('gold_threshold', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Trophy className="h-5 w-5 text-purple-500" />
                <div className="flex-1">
                  <Label htmlFor="platinum_threshold">Platinum</Label>
                  <Input
                    id="platinum_threshold"
                    type="number"
                    value={pointConfig.platinum_threshold}
                    onChange={(e) => handleInputChange('platinum_threshold', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        </MagicCard>
      </div>

      {/* Status Toggle */}
      <Card>
        <CardHeader>
          <CardTitle>Configuration Status</CardTitle>
          <CardDescription>Enable or disable the point system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={pointConfig.is_active}
              onCheckedChange={(checked) => handleInputChange('is_active', checked)}
            />
            <Label htmlFor="is_active">
              {pointConfig.is_active ? 'Point system is active' : 'Point system is disabled'}
            </Label>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
