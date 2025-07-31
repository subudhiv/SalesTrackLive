"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  useEffect(() => {
    // Create Supabase client
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    // Get code from URL
    const code = searchParams.get('code');
    
    // If code exists, we will exchange it for a session
    if (code) {
      const handleCodeExchange = async () => {
        try {
          // Exchange the code for a session
          await supabase.auth.exchangeCodeForSession(code);
          
          // Get current session
          const { data: { session } } = await supabase.auth.getSession();
          
          if (session) {
            // Redirect to dashboard if session exists
            router.push('/dashboard');
          } else {
            // Redirect to sign in if something went wrong
            router.push('/auth');
          }
        } catch (error) {
          console.error("Error exchanging code for session:", error);
          router.push('/auth');
        }
      };
      
      handleCodeExchange();
    } else {
      // If no code in URL, redirect to sign in
      router.push('/auth');
    }
  }, [router, searchParams]);
  
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto"></div>
        <h2 className="text-xl font-medium mt-4">Completing authentication...</h2>
        <p className="text-muted-foreground mt-2">Please wait while we log you in.</p>
      </div>
    </div>
  );
} 