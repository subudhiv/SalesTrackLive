"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Edit, Calendar, MapPin, Phone, Mail, Briefcase, GraduationCap, Truck, DollarSign, Contact } from "lucide-react";

export default function MerchandiserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [isLoading, setIsLoading] = useState(true);
  const [merchandiser, setMerchandiser] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMerchandiserDetails = async () => {
      setIsLoading(true);
      try {
        // Fetch merchandiser details via API
        const response = await fetch(`/api/profiles/${id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch merchandiser: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data) {
          throw new Error("Merchandiser not found");
        }
        
        console.log("Fetched merchandiser details:", data);
        setMerchandiser(data);
        
        // Fetch visits for this merchandiser
        const visitsResponse = await fetch(`/api/visits?merchandiserId=${id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (visitsResponse.ok) {
          const visitsData = await visitsResponse.json();
          console.log("Fetched visits:", visitsData);
          setVisits(visitsData || []);
        }
      } catch (error) {
        console.error("Error fetching merchandiser details:", error);
        setError(error instanceof Error ? error.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    };
    
    if (id) {
      fetchMerchandiserDetails();
    }
  }, [id]);

  // Calculate statistics
  const totalVisits = visits.length;
  const completedVisits = visits.filter(visit => visit.status === 'completed').length;
  const inProgressVisits = visits.filter(visit => visit.status === 'in-progress').length;
  const completionRate = totalVisits > 0 ? Math.round((completedVisits / totalVisits) * 100) : 0;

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
          <a href="/dashboard/salespeople">Back to Merchandisers</a>
        </Button>
      </div>
    );
  }

  if (!merchandiser) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[600px]">
        <p className="text-red-500 mb-4">Merchandiser not found</p>
        <Button variant="outline" asChild>
          <a href="/dashboard/salespeople">Back to Merchandisers</a>
        </Button>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" asChild>
            <a href="/dashboard/salespeople">
              <ArrowLeft className="h-4 w-4" />
            </a>
          </Button>
          <h1 className="text-3xl font-bold">Merchandiser Details</h1>
        </div>
        <Button asChild>
          <a href={`/dashboard/salespeople/edit/${merchandiser.id}`}>
            <Edit className="mr-2 h-4 w-4" /> Edit Merchandiser
          </a>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <Card className="md:col-span-1">
          <CardContent className="pt-6 flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 mb-4">
              <AvatarImage 
                src={merchandiser.avatar_url || `https://ui-avatars.com/api/?name=${merchandiser.fullname.replace(" ", "+")}&size=96`} 
                alt={merchandiser.fullname} 
              />
              <AvatarFallback className="text-2xl">{merchandiser.fullname.charAt(0)}</AvatarFallback>
            </Avatar>
            <h2 className="text-xl font-bold">{merchandiser.fullname}</h2>
            <p className="text-sm text-muted-foreground mb-4">{merchandiser.email}</p>
            
            <div className="space-y-2 w-full text-left mt-4">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{merchandiser.phone || 'Not provided'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{merchandiser.region ? merchandiser.region.charAt(0).toUpperCase() + merchandiser.region.slice(1) : 'Not assigned'} Region</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>Joined: {formatDate(merchandiser.createdat)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Address</h3>
                <p>{merchandiser.address || 'Not provided'}</p>
                <p>{merchandiser.city || ''}{merchandiser.city && merchandiser.state ? ', ' : ''}{merchandiser.state || ''} {merchandiser.postal_code || ''}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Education</h3>
                <p>{merchandiser.education || 'Not provided'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Experience</h3>
                <p>{merchandiser.experience_years || 'Not provided'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Transport Mode</h3>
                <p>{merchandiser.transport_mode || 'Not provided'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Assigned Area</h3>
                <p>{merchandiser.assigned_area || 'Not provided'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Emergency Contact</h3>
                <p>{merchandiser.emergency_contact || 'Not provided'}</p>
              </div>
              <div className="md:col-span-2">
                <h3 className="text-sm font-medium text-muted-foreground">Notes</h3>
                <p>{merchandiser.notes || 'No notes'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Performance Summary</CardTitle>
          <CardDescription>Overview of merchandiser activity and performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-background p-4 rounded-lg border">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Total Visits</h3>
              <p className="text-2xl font-bold">{totalVisits}</p>
            </div>
            <div className="bg-background p-4 rounded-lg border">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Completed Visits</h3>
              <p className="text-2xl font-bold">{completedVisits}</p>
            </div>
            <div className="bg-background p-4 rounded-lg border">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">In Progress</h3>
              <p className="text-2xl font-bold">{inProgressVisits}</p>
            </div>
            <div className="bg-background p-4 rounded-lg border">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Completion Rate</h3>
              <p className="text-2xl font-bold">{completionRate}%</p>
            </div>
          </div>
          
          <Tabs defaultValue="recent">
            <TabsList>
              <TabsTrigger value="recent">Recent Visits</TabsTrigger>
              <TabsTrigger value="pending">Pending Visits</TabsTrigger>
            </TabsList>
            <TabsContent value="recent">
              {visits.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground">No visits recorded for this merchandiser</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Store</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visits.slice(0, 5).map((visit) => (
                      <TableRow key={visit.id}>
                        <TableCell>{formatDate(visit.visitdate)}</TableCell>
                        <TableCell>{visit.stores?.name || 'Unknown Store'}</TableCell>
                        <TableCell>{visit.visittype}</TableCell>
                        <TableCell>
                          <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            visit.status === 'completed'
                              ? 'bg-green-100 text-green-800' 
                              : visit.status === 'in-progress'
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {visit.status}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
            <TabsContent value="pending">
              {visits.filter(v => v.status === 'pending' || v.status === 'in-progress').length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground">No pending visits</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Store</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visits
                      .filter(v => v.status === 'pending' || v.status === 'in-progress')
                      .map((visit) => (
                        <TableRow key={visit.id}>
                          <TableCell>{formatDate(visit.visitdate)}</TableCell>
                          <TableCell>{visit.stores?.name || 'Unknown Store'}</TableCell>
                          <TableCell>{visit.visittype}</TableCell>
                          <TableCell>
                            <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              visit.status === 'in-progress'
                                ? 'bg-blue-100 text-blue-800' 
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {visit.status}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
} 