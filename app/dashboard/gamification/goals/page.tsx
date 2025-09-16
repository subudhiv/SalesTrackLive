"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Award, 
  Plus, 
  RefreshCw, 
  Edit,
  Trash2,
  Target,
  CheckCircle,
  XCircle
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface ActivityGoal {
  id: string;
  admin_id: string;
  activity_type: string;
  daily_target: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const ACTIVITY_TYPES = [
  { value: 'store_visit', label: 'Store Visit', icon: '🏪' },
  { value: 'order', label: 'Order', icon: '🛒' },
  { value: 'new_store', label: 'New Store', icon: '🆕' },
  { value: 'competitor_insight', label: 'Competitor Insight', icon: '🔍' },
  { value: 'market_trend', label: 'Market Trend', icon: '📈' },
  { value: 'consumer_insight', label: 'Consumer Insight', icon: '👥' },
  { value: 'sales_analysis', label: 'Sales Analysis', icon: '📊' },
  { value: 'sales_value_achievement', label: 'Sales Value Achievement', icon: '💰' }
];

export default function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<ActivityGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<ActivityGoal | null>(null);
  const [newGoal, setNewGoal] = useState({
    activity_type: '',
    daily_target: 0,
    is_active: true
  });
  
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchGoals = async () => {
    try {
      if (!user?.id) return;
      
      const { data, error } = await supabaseClient
        .from('activity_goals')
        .select('*')
        .eq('admin_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching goals:', error);
        return;
      }
      
      setGoals(data || []);
    } catch (error) {
      console.error('Error in fetchGoals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addGoal = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return;
    }

    if (!newGoal.activity_type) {
      toast({
        title: "Error",
        description: "Please select an activity type",
        variant: "destructive"
      });
      return;
    }

    if (newGoal.daily_target <= 0) {
      toast({
        title: "Error",
        description: "Daily target must be greater than 0",
        variant: "destructive"
      });
      return;
    }
    
    setIsSaving(true);
    try {
      const goalData = {
        admin_id: user.id,
        activity_type: newGoal.activity_type,
        daily_target: newGoal.daily_target,
        is_active: newGoal.is_active
      };

      console.log('Upserting goal data:', goalData);

      // Use upsert to insert or update
      const { data, error } = await supabaseClient
        .from('activity_goals')
        .upsert([goalData], {
          onConflict: 'admin_id,activity_type'
        })
        .select()
        .single();

      if (error) {
        console.error('Error upserting goal:', error);
        toast({
          title: "Error",
          description: `Failed to save goal: ${error.message}`,
          variant: "destructive"
        });
        return;
      }

      // Update the goals list - replace if exists, add if new
      const existingGoalIndex = goals.findIndex(g => g.id === data.id);
      if (existingGoalIndex >= 0) {
        // Update existing goal
        const updatedGoals = [...goals];
        updatedGoals[existingGoalIndex] = data;
        setGoals(updatedGoals);
        toast({
          title: "Success",
          description: "Goal updated successfully",
        });
      } else {
        // Add new goal
        setGoals([data, ...goals]);
        toast({
          title: "Success",
          description: "Goal added successfully",
        });
      }

      setNewGoal({ activity_type: '', daily_target: 0, is_active: true });
      setShowAddForm(false);
    } catch (error) {
      console.error('Error in addGoal:', error);
      toast({
        title: "Error",
        description: `An unexpected error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updateGoal = async (goal: ActivityGoal) => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return;
    }

    if (!goal.activity_type) {
      toast({
        title: "Error",
        description: "Please select an activity type",
        variant: "destructive"
      });
      return;
    }

    if (goal.daily_target <= 0) {
      toast({
        title: "Error",
        description: "Daily target must be greater than 0",
        variant: "destructive"
      });
      return;
    }
    
    setIsSaving(true);
    try {
      const updateData = {
        activity_type: goal.activity_type,
        daily_target: goal.daily_target,
        is_active: goal.is_active,
        updated_at: new Date().toISOString()
      };

      console.log('Updating goal data:', updateData);

      const { error } = await supabaseClient
        .from('activity_goals')
        .update(updateData)
        .eq('id', goal.id);

      if (error) {
        console.error('Error updating goal:', error);
        toast({
          title: "Error",
          description: `Failed to update goal: ${error.message}`,
          variant: "destructive"
        });
        return;
      }

      setGoals(goals.map(g => g.id === goal.id ? goal : g));
      setEditingGoal(null);
      toast({
        title: "Success",
        description: "Goal updated successfully",
      });
    } catch (error) {
      console.error('Error in updateGoal:', error);
      toast({
        title: "Error",
        description: `An unexpected error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const deleteGoal = async (goalId: string) => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const { error } = await supabaseClient
        .from('activity_goals')
        .delete()
        .eq('id', goalId);

      if (error) {
        console.error('Error deleting goal:', error);
        toast({
          title: "Error",
          description: `Failed to delete goal: ${error.message}`,
          variant: "destructive"
        });
        return;
      }

      setGoals(goals.filter(g => g.id !== goalId));
      toast({
        title: "Success",
        description: "Goal deleted successfully",
      });
    } catch (error) {
      console.error('Error in deleteGoal:', error);
      toast({
        title: "Error",
        description: `An unexpected error occurred: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  const handleInputChange = (field: keyof ActivityGoal, value: string | number | boolean) => {
    if (editingGoal) {
      setEditingGoal({
        ...editingGoal,
        [field]: value
      });
    } else {
      setNewGoal({
        ...newGoal,
        [field]: value
      });
    }
  };

  const getActivityTypeInfo = (activityType: string) => {
    return ACTIVITY_TYPES.find(type => type.value === activityType) || { label: activityType, icon: '📋' };
  };


  useEffect(() => {
    if (user) {
      fetchGoals();
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading goals...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Activity Goals</h1>
          <p className="text-muted-foreground">Set daily targets for different activities to motivate your team</p>
        </div>
        <Button onClick={() => setShowAddForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Goal
        </Button>
      </div>

      {/* Add/Edit Form */}
      {(showAddForm || editingGoal) && (
        <Card className="relative z-50">
          <CardHeader>
            <CardTitle>
              {editingGoal ? 'Edit Goal' : 'Add New Goal'}
            </CardTitle>
            <CardDescription>
              {editingGoal ? 'Update the goal details' : 'Create a new activity goal for your team'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Label htmlFor="activity_type">Activity Type</Label>
                <select
                  id="activity_type"
                  className="w-full p-2 border rounded-md bg-background relative z-50"
                  value={editingGoal?.activity_type || newGoal.activity_type}
                  onChange={(e) => handleInputChange('activity_type', e.target.value)}
                >
                  <option value="">Select activity type</option>
                  {ACTIVITY_TYPES.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.icon} {type.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="daily_target">Daily Target</Label>
                <Input
                  id="daily_target"
                  type="number"
                  value={editingGoal?.daily_target || newGoal.daily_target}
                  onChange={(e) => handleInputChange('daily_target', parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={editingGoal?.is_active ?? newGoal.is_active}
                  onCheckedChange={(checked) => handleInputChange('is_active', checked)}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={editingGoal ? () => updateGoal(editingGoal) : addGoal}
                disabled={isSaving}
              >
                {isSaving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Award className="h-4 w-4 mr-2" />
                )}
                {editingGoal ? 'Update Goal' : 'Add Goal'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowAddForm(false);
                  setEditingGoal(null);
                  setNewGoal({ activity_type: '', daily_target: 0, is_active: true });
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Goals List */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Current Goals ({goals.length})
          </CardTitle>
          <CardDescription>Manage your team's activity goals and targets</CardDescription>
        </CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <div className="text-center py-8">
              <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Goals Set</h3>
              <p className="text-muted-foreground mb-4">Create your first activity goal to get started.</p>
              <Button onClick={() => setShowAddForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Goal
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Activity</TableHead>
                  <TableHead>Daily Target</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goals.map((goal) => {
                  const activityInfo = getActivityTypeInfo(goal.activity_type);
                  return (
                    <TableRow key={goal.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{activityInfo.icon}</span>
                          <span className="font-medium">{activityInfo.label}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {goal.daily_target}
                      </TableCell>
                      <TableCell>
                        <Badge variant={goal.is_active ? "default" : "secondary"}>
                          {goal.is_active ? (
                            <><CheckCircle className="h-3 w-3 mr-1" />Active</>
                          ) : (
                            <><XCircle className="h-3 w-3 mr-1" />Inactive</>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(goal.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingGoal(goal)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteGoal(goal.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
