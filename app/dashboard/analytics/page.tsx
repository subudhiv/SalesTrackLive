import AnalyticsClient from './components/AnalyticsClient';
import { Suspense } from 'react';
import { Card, CardContent } from "@/components/ui/card";

export default function AnalyticsPage() {
  return (
    <Suspense fallback={
      <Card>
        <CardContent className="p-6">
          <div className="h-[400px] w-full flex items-center justify-center">
            <p className="text-muted-foreground">Loading analytics data...</p>
          </div>
        </CardContent>
      </Card>
    }>
      <AnalyticsClient />
    </Suspense>
  );
} 