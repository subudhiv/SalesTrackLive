"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useAuth } from "@/app/context/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Save, UserPlus, UserMinus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { Label } from "@/components/ui/label";

interface MerchandiserType {
  id: string;
  fullname: string;
  email: string;
  phone?: string;
  region?: string;
  isAssigned: boolean;
}

export default function ManagerTeamPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const managerId = params?.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [manager, setManager] = useState<any>(null);
  const [merchandisers, setMerchandisers] = useState<MerchandiserType[]>([]);
  const [error, setError] = useState<string | null>(null);

  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    if (!managerId || !user) return;
    
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch manager details
        const { data: managerData, error: managerError } = await supabaseClient
          .from('profiles')
          .select('*')
          .eq('id', managerId)
          .eq('role', 'manager')
          .single();
          
        if (managerError) {
          console.error("Error fetching manager:", managerError);
          setError("Failed to load manager details.");
          return;
        }
        
        if (!managerData) {
          setError("Manager not found.");
          return;
        }
        
        setManager(managerData);
        
        // Fetch all merchandisers belonging to this admin
        const { data: allMerchandisers, error: merchandisersError } = await supabaseClient
          .from('profiles')
          .select('*')
          .eq('admin_id', user.id)
          .eq('role', 'merchandiser');
          
        if (merchandisersError) {
          console.error("Error fetching merchandisers:", merchandisersError);
          setError("Failed to load merchandisers.");
          return;
        }
        
        // Fetch currently assigned merchandisers for this manager
        const { data: managedData, error: managedError } = await supabaseClient
          .from('manager_managed_merchandisers')
          .select('merchandiser_id')
          .eq('manager_id', managerId);
          
        if (managedError) {
          console.error("Error fetching assigned merchandisers:", managedError);
          // If table doesn't exist yet, we'll just assume no assignments
          const formattedMerchandisers = (allMerchandisers || []).map(m => ({
            ...m,
            isAssigned: false
          }));
          setMerchandisers(formattedMerchandisers);
          return;
        }
        
        // Create a set of assigned merchandiser IDs for quick lookup
        const assignedMerchandiserIds = new Set((managedData || []).map(m => m.merchandiser_id));
        
        // Format merchandisers with assignment status
        const formattedMerchandisers = (allMerchandisers || []).map(m => ({
          ...m,
          isAssigned: assignedMerchandiserIds.has(m.id)
        }));
        
        setMerchandisers(formattedMerchandisers);
      } catch (error) {
        console.error("Error in fetchData:", error);
        setError("An unexpected error occurred while loading data.");
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [managerId, user]);
  
  const handleToggleAssignment = (merchandiserId: string) => {
    setMerchandisers(prev => 
      prev.map(m => 
        m.id === merchandiserId 
          ? { ...m, isAssigned: !m.isAssigned } 
          : m
      )
    );
  };
  
  const handleSaveChanges = async () => {
    if (!managerId || !user) return;
    
    setIsSaving(true);
    setError(null);
    
    try {
      // Get previously assigned merchandisers
      const { data: previousAssignments, error: fetchError } = await supabaseClient
        .from('manager_managed_merchandisers')
        .select('merchandiser_id')
        .eq('manager_id', managerId);
        
      if (fetchError && !fetchError.message.includes("does not exist")) {
        console.error("Error fetching current assignments:", fetchError);
        setError("Failed to update team assignments.");
        return;
      }
      
      const previousAssignedIds = new Set((previousAssignments || []).map(a => a.merchandiser_id));
      const currentAssignedIds = new Set(merchandisers.filter(m => m.isAssigned).map(m => m.id));
      
      // Calculate merchandisers to add and remove
      const toAdd = merchandisers
        .filter(m => m.isAssigned && !previousAssignedIds.has(m.id))
        .map(m => m.id);
        
      const toRemove = Array.from(previousAssignedIds)
        .filter(id => !currentAssignedIds.has(id));
      
      // Add new assignments
      if (toAdd.length > 0) {
        const assignmentsToAdd = toAdd.map(merchandiserId => ({
          manager_id: managerId,
          merchandiser_id: merchandiserId,
          admin_id: user.id,
          assigned_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }));
        
        const { error: addError } = await supabaseClient
          .from('manager_managed_merchandisers')
          .insert(assignmentsToAdd);
          
        if (addError) {
          console.error("Error adding assignments:", addError);
          setError("Failed to add new team members.");
          return;
        }
      }
      
      // Remove old assignments
      if (toRemove.length > 0) {
        for (const merchandiserId of toRemove) {
          const { error: removeError } = await supabaseClient
            .from('manager_managed_merchandisers')
            .delete()
            .eq('manager_id', managerId)
            .eq('merchandiser_id', merchandiserId);
            
          if (removeError) {
            console.error(`Error removing assignment for ${merchandiserId}:`, removeError);
            setError("Failed to remove some team members.");
            return;
          }
        }
      }
      
      toast({
        title: "Team updated",
        description: "The manager's team has been updated successfully.",
        duration: 3000
      });
      
      // Wait a moment before redirecting
      setTimeout(() => {
        router.push('/dashboard/salespeople');
      }, 1500);
      
    } catch (error) {
      console.error("Error saving team changes:", error);
      setError("An unexpected error occurred while saving changes.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[600px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[600px]">
        <p className="text-red-500 mb-4">{error}</p>
        <Button variant="outline" asChild>
          <a href="/dashboard/salespeople">Back to Sales Team</a>
        </Button>
      </div>
    );
  }

  if (!manager) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[600px]">
        <p className="text-red-500 mb-4">Manager not found</p>
        <Button variant="outline" asChild>
          <a href="/dashboard/salespeople">Back to Sales Team</a>
        </Button>
      </div>
    );
  }

  const assignedCount = merchandisers.filter(m => m.isAssigned).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" asChild>
            <a href="/dashboard/salespeople">
              <ArrowLeft className="h-4 w-4" />
            </a>
          </Button>
          <h1 className="text-3xl font-bold">Manage Team</h1>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manager Details</CardTitle>
          <CardDescription>
            {manager.fullname} is a manager in the {manager.region || 'unspecified'} region
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p>{manager.email}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Phone</p>
              <p>{manager.phone || 'Not provided'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Team Assignment</CardTitle>
          <CardDescription>
            Select merchandisers that will be managed by {manager.fullname}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="text-sm text-muted-foreground mb-2">
              Selected: {assignedCount} merchandisers
            </div>
          </div>
          
          {merchandisers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No merchandisers available to assign.
            </div>
          ) : (
            <div className="border rounded-md p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {merchandisers.map((merchandiser) => (
                  <div 
                    key={merchandiser.id} 
                    className={`flex items-center space-x-2 p-2 border rounded ${
                      merchandiser.isAssigned ? 'bg-primary/5 border-primary/20' : 'hover:bg-accent'
                    }`}
                  >
                    <Checkbox 
                      id={`merchandiser-${merchandiser.id}`}
                      checked={merchandiser.isAssigned}
                      onCheckedChange={() => handleToggleAssignment(merchandiser.id)}
                    />
                    <Label 
                      htmlFor={`merchandiser-${merchandiser.id}`}
                      className="flex flex-col cursor-pointer w-full"
                    >
                      <span>{merchandiser.fullname}</span>
                      <span className="text-xs text-muted-foreground">{merchandiser.email}</span>
                    </Label>
                    {merchandiser.isAssigned ? (
                      <UserMinus 
                        className="h-4 w-4 text-red-500 cursor-pointer" 
                        onClick={() => handleToggleAssignment(merchandiser.id)}
                      />
                    ) : (
                      <UserPlus 
                        className="h-4 w-4 text-green-500 cursor-pointer" 
                        onClick={() => handleToggleAssignment(merchandiser.id)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="flex justify-between">
        <Button variant="outline" asChild>
          <a href="/dashboard/salespeople">
            Cancel
          </a>
        </Button>
        <Button 
          onClick={handleSaveChanges}
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
