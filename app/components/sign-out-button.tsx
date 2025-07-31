"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/app/context/auth-context";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface SignOutButtonProps {
  className?: string;
  children: React.ReactNode;
}

export default function SignOutButton({ className, children }: SignOutButtonProps) {
  const { signOut } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      await signOut();
      router.refresh(); // Force refresh to update auth state
    } catch (error) {
      console.error("Error signing out:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="ghost"
      className={className}
      onClick={handleSignOut}
      disabled={isLoading}
    >
      {isLoading ? "Signing out..." : children}
    </Button>
  );
} 