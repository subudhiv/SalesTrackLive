import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import IssuesClient from "./components/IssuesClient";

import MagicCard from "@/components/MagicCard";
export default function IssuesPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto py-6 space-y-8">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-20" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    }>
      <IssuesClient />
    </Suspense>
  );
}
