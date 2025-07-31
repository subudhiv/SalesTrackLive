"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/auth-context";
import { createBrowserClient } from "@supabase/ssr";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";

export default function AdminEditPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Fetch admin profile on mount
  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (data) {
        setProfile(data);
        setFullName(data.fullname || "");
        setPhone(data.phone || "");
      }
    };
    fetchProfile();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      // Update profiles table
      const { error: profileError } = await supabaseClient
        .from("profiles")
        .update({ fullname: fullName, phone })
        .eq("id", user.id);

      // Update auth.users (user_metadata)
      const { error: userError } = await supabaseClient.auth.updateUser({
        data: { full_name: fullName }
      });

      if (profileError || userError) {
        toast({
          title: "Update failed",
          description: profileError?.message || userError?.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Profile updated!",
          description: "Your admin profile has been updated.",
        });
        router.push("/dashboard/salespeople");
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return <div className="p-8 text-center">Loading...</div>;
  }
  if (!profile) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  return (
    <div className="max-w-xl mx-auto mt-10">
      <Card>
        <CardHeader>
          <CardTitle>Edit Admin Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block mb-1 font-medium">Display Name</label>
              <Input
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required
                placeholder="Enter your name"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Phone Number</label>
              <Input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Enter your phone number"
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Email</label>
              <Input value={profile.email || user.email} readOnly className="bg-gray-100" />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 