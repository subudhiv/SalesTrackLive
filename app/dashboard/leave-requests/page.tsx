import { Suspense } from "react";
import { Card, CardContent } from "@/components/ui/card";
import LeaveRequestsClient from "./components/LeaveRequestsClient";

import MagicCard from "@/components/MagicCard";
export default function LeaveRequestsPage() {
  return (
    <Suspense fallback={
      <MagicCard enableStars={true} enableBorderGlow={true} glowColor="245, 158, 11" clickEffect={true}>
        <Card>
          <CardContent className="p-6">
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          </CardContent>
        </Card>
      </MagicCard>
    }>
      <LeaveRequestsClient />
    </Suspense>
  );
} 