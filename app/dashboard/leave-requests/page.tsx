import { Suspense } from "react";
import { Card, CardContent } from "@/components/ui/card";
import LeaveRequestsClient from "./components/LeaveRequestsClient";

export default function LeaveRequestsPage() {
  return (
    <Suspense fallback={
      <Card>
        <CardContent className="p-6">
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    }>
      <LeaveRequestsClient />
    </Suspense>
  );
} 