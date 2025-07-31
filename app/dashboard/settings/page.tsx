"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, CreditCard, Settings } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and application settings.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="cursor-pointer hover:bg-accent/10" onClick={() => router.push("/dashboard/settings/company")}>
          <CardHeader>
            <Building className="h-8 w-8 mb-2" />
            <CardTitle>Company Settings</CardTitle>
            <CardDescription>
              Manage your company details, logo, and contact information.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">
              Manage Company Settings
            </Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-accent/10">
          <CardHeader>
            <CreditCard className="h-8 w-8 mb-2" />
            <CardTitle>Billing Settings</CardTitle>
            <CardDescription>
              Manage your billing information, payment methods and invoices.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">
              Manage Billing
            </Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-accent/10">
          <CardHeader>
            <Settings className="h-8 w-8 mb-2" />
            <CardTitle>App Settings</CardTitle>
            <CardDescription>
              Configure application preferences and defaults.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full">
              Configure App
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 