"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/app/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ArrowLeft, Edit, MapPin, Phone, Mail, Store, Calendar, Clock, 
  Users, Clock5, Clock10, Check, XCircle, Percent, Star, Truck, AlertCircle, Trash2
} from "lucide-react";

export default function StoreDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [store, setStore] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchStore() {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch store details
        const { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('*')
          .eq('id', id)
          .single();
        
        if (storeError) {
          throw storeError;
        }
        
        setStore(storeData);
        
        try {
          // Fetch recent visits for the store
          const { data: visitsData, error: visitsError } = await supabase
            .from('visits')
            .select('*')
            .eq('storeid', id)
            .order('visitdate', { ascending: false })
            .limit(5);
          
          if (visitsError) {
            console.error('Error fetching visits details:', visitsError);
          } else {
            // If we have visits, fetch merchandiser profiles separately
            let visitsWithMerchandisers = visitsData || [];
            if (visitsData && visitsData.length > 0) {
              // Get unique merchandiser IDs
              const merchandiserIds = [...new Set(visitsData.map(visit => visit.merchandiserid))].filter(Boolean);
              
              if (merchandiserIds.length > 0) {
                // Fetch profiles for merchandisers
                const { data: merchandisersData, error: merchandisersError } = await supabase
                  .from('profiles')
                  .select('id, fullname')
                  .in('id', merchandiserIds);
                  
                if (!merchandisersError && merchandisersData) {
                  // Create a map of merchandisers by ID
                  const merchandisersMap: Record<string, { id: string; fullname: string }> = merchandisersData.reduce((map, profile) => {
                    map[profile.id] = profile;
                    return map;
                  }, {} as Record<string, { id: string; fullname: string }>);
                  
                  // Add merchandiser info to each visit
                  visitsWithMerchandisers = visitsData.map(visit => ({
                    ...visit,
                    merchandiser: visit.merchandiserid ? {
                      full_name: merchandisersMap[visit.merchandiserid]?.fullname || 'Unknown'
                    } : null
                  }));
                }
              }
            }
            
            setVisits(visitsWithMerchandisers);
          }
        } catch (visitError) {
          console.error('Exception fetching visits:', visitError);
          // Don't throw here, just log the error and continue
        }
      } catch (error: any) {
        console.error('Error fetching store:', error);
        setError('Failed to load store. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchStore();
    }
  }, [id]);
  
  if (loading) {
    return <div className="p-6 text-center">Loading store information...</div>;
  }
  
  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => router.back()}
        >
          Go Back
        </Button>
      </div>
    );
  }
  
  if (!store) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded">
          Store not found.
        </div>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => router.back()}
        >
          Go Back
        </Button>
      </div>
    );
  }
  
  // Helper function to render boolean values
  const renderBooleanValue = (value: boolean | null | undefined) => {
    if (value === true) return <Check className="h-4 w-4 text-green-500" />;
    if (value === false) return <XCircle className="h-4 w-4 text-red-500" />;
    return "Not specified";
  };
  
  // Helper function to render rating as stars
  const renderRating = (rating: number | null | undefined) => {
    if (!rating) return "Not rated";
    const stars = [];
    for (let i = 0; i < 5; i++) {
      if (i < rating) {
        stars.push(<Star key={i} className="h-4 w-4 text-yellow-500 inline" />);
      } else {
        stars.push(<Star key={i} className="h-4 w-4 text-gray-300 inline" />);
      }
    }
    return <div className="flex">{stars}</div>;
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Store Details</h1>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => router.push(`/dashboard/stores/visit-history/${id}`)}
          >
            View Visit History
          </Button>
          <Button 
            onClick={() => router.push(`/dashboard/stores/edit/${id}`)}
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit Store
          </Button>
          <Button 
            variant="destructive"
            onClick={() => router.push(`/dashboard/stores/delete/${id}`)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Store Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 bg-gray-100 rounded-md overflow-hidden">
                {store.storeexteriorphoto ? (
                  <img 
                    src={store.storeexteriorphoto} 
                    alt={store.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Store className="h-8 w-8 text-gray-400" />
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-semibold">{store.name}</h2>
                <div className="text-sm text-muted-foreground">{store.category || 'Uncategorized'}</div>
                <div className="mt-2 space-x-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    store.status === 'active' 
                      ? 'bg-green-100 text-green-800' 
                      : store.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {store.status ? store.status.charAt(0).toUpperCase() + store.status.slice(1) : 'Unknown'}
                  </span>
                  
                  {store.storetype && (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
                      {store.storetype}
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="pt-4">
              <h3 className="font-medium mb-2">Address</h3>
              <div className="flex items-start gap-2 text-gray-700">
                <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p>{store.address}</p>
                  <p>{store.city}, {store.state} {store.postalcode}</p>
                </div>
              </div>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-medium mb-2">Contact Information</h3>
              <div className="space-y-2">
                {store.contactperson && (
                  <div className="text-gray-700">Contact Person: {store.contactperson}</div>
                )}
                {store.contactnumber && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <Phone className="h-4 w-4" />
                    <span>{store.contactnumber}</span>
                  </div>
                )}
                {store.email && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <Mail className="h-4 w-4" />
                    <span>{store.email}</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-medium mb-3">Store Analytics</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Store Size</div>
                  <div className="font-medium">{store.storesize || 'Not specified'}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Customers Per Day</div>
                  <div className="font-medium">{store.customersperday || 'Not specified'}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Rush Hour</div>
                  <div className="font-medium">
                    {store.rushhourtimestart && store.rushhourtimeend ? 
                      `${store.rushhourtimestart} - ${store.rushhourtimeend}` : 
                      'Not specified'}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Preferred Visit Time</div>
                  <div className="font-medium">{store.preferredvisittime || 'Not specified'}</div>
                </div>
              </div>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-medium mb-3">Merchandising Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Shelf Space</div>
                  <div className="font-medium">{store.shelfspace || 'Not specified'}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Number of Shelves</div>
                  <div className="font-medium">{store.numberofshelves || 'Not specified'}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Has POSM</div>
                  <div className="font-medium flex items-center">
                    {renderBooleanValue(store.hasposm)}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Available POSM Space</div>
                  <div className="font-medium">{store.availableposmspace || 'Not specified'}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Has Visit Permission</div>
                  <div className="font-medium flex items-center">
                    {renderBooleanValue(store.hasvisitpermission)}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Has Merchandising Permission</div>
                  <div className="font-medium flex items-center">
                    {renderBooleanValue(store.hasmerchandisingpermission)}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Pricing Compliance</div>
                  <div className="font-medium flex items-center">
                    {renderBooleanValue(store.pricingcompliance)}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-medium mb-3">Competitive Analysis</h3>
              {store.competitorpresence ? (
                <div className="bg-gray-50 p-3 rounded">
                  <pre className="text-xs overflow-auto">
                    {typeof store.competitorpresence === 'object' 
                      ? JSON.stringify(store.competitorpresence, null, 2) 
                      : store.competitorpresence}
                  </pre>
                </div>
              ) : (
                <div className="text-gray-500">No competitor information available</div>
              )}
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-medium mb-3">Notes</h3>
              <p className="text-gray-700 whitespace-pre-line">
                {store.notes || 'No notes available'}
              </p>
            </div>
            
            {(store.storeinteriorphoto || store.shelfphoto) ? (
              <div className="border-t pt-4 mt-4">
                <h3 className="font-medium mb-3">Store Photos</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {store.storeinteriorphoto && (
                    <div>
                      <div className="text-sm mb-1 text-gray-500">Interior</div>
                      <img 
                        src={store.storeinteriorphoto} 
                        alt="Store Interior" 
                        className="w-full h-40 object-cover rounded-md"
                      />
                    </div>
                  )}
                  {store.shelfphoto && (
                    <div>
                      <div className="text-sm mb-1 text-gray-500">Shelf</div>
                      <img 
                        src={store.shelfphoto} 
                        alt="Store Shelf" 
                        className="w-full h-40 object-cover rounded-md"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
        
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Store Ratings</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm text-gray-500 mb-1">Potential Rating</dt>
                  <dd>{renderRating(parseInt(store.potentialrating))}</dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 mb-1">Accessibility Rating</dt>
                  <dd>{renderRating(parseInt(store.accessibilityrating))}</dd>
                </div>
                <div className="border-t my-2 pt-2">
                  <dt className="text-sm text-gray-500 mb-1">Visit Frequency</dt>
                  <dd className="font-medium">{store.visitfrequency || 'Not specified'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 mb-1">Visit Day</dt>
                  <dd className="font-medium">{store.visitday || 'Not specified'}</dd>
                </div>
                <div className="border-t my-2 pt-2">
                  <dt className="text-sm text-gray-500 mb-1">Created By</dt>
                  <dd className="text-right">{store.createdby || 'Unknown'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 mb-1">Created At</dt>
                  <dd className="text-right">{store.createdat ? new Date(store.createdat).toLocaleDateString() : 'Unknown'}</dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 mb-1">Last Updated</dt>
                  <dd className="text-right">{store.updatedat ? new Date(store.updatedat).toLocaleDateString() : 'Unknown'}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Recent Visits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {visits.length > 0 ? (
                <>
                  {visits.map(visit => (
                    <div key={visit.id} className="border-b pb-3 last:border-0">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-500" />
                          <span>{new Date(visit.visitdate).toLocaleDateString()}</span>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-xs ${
                          visit.status === 'completed' ? 'bg-green-100 text-green-800' :
                          visit.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {visit.status}
                        </span>
                      </div>
                      
                      <div className="mt-1 text-sm text-gray-500">
                        {visit.merchandiser?.full_name || 'Unknown merchandiser'}
                      </div>
                      
                      {visit.checkintime && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          {new Date(visit.checkintime).toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <div className="text-center py-3 text-gray-500">No recent visits</div>
              )}
              
              <Button variant="outline" className="w-full" onClick={() => router.push(`/dashboard/stores/visit-history/${id}`)}>
                View All Visits
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 