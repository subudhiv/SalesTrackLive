"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function DebugAuthPage() {
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const runDiagnostics = async () => {
      const info: any = {};
      
      try {
        // Check environment variables
        info.envVars = {
          url: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'SET' : 'NOT SET',
          key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'SET' : 'NOT SET',
          urlValue: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 20) + '...',
        };

        // Create Supabase client
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        info.clientCreated = 'SUCCESS';

        // Test session fetch
        try {
          const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
          info.sessionTest = {
            success: !sessionError,
            error: sessionError?.message || null,
            hasSession: !!sessionData.session,
            userId: sessionData.session?.user?.id || null
          };
        } catch (sessionErr) {
          info.sessionTest = {
            success: false,
            error: sessionErr instanceof Error ? sessionErr.message : String(sessionErr),
            hasSession: false,
            userId: null
          };
        }

        // Test database connection
        try {
          const { data: dbData, error: dbError } = await supabase
            .from('profiles')
            .select('count', { count: 'exact', head: true });
          
          info.dbTest = {
            success: !dbError,
            error: dbError?.message || null,
            count: dbData?.length || 0
          };
        } catch (dbErr) {
          info.dbTest = {
            success: false,
            error: dbErr instanceof Error ? dbErr.message : String(dbErr),
            count: 0
          };
        }

        // Test auth state change listener
        try {
          const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
              console.log('Auth state change:', event, session?.user?.id);
            }
          );
          
          info.authListener = 'SUCCESS';
          subscription.unsubscribe();
        } catch (listenerErr) {
          info.authListener = {
            success: false,
            error: listenerErr instanceof Error ? listenerErr.message : String(listenerErr)
          };
        }

      } catch (error) {
        info.generalError = error instanceof Error ? error.message : String(error);
      }

      setDebugInfo(info);
      setIsLoading(false);
    };

    runDiagnostics();
  }, []);

  if (isLoading) {
    return <div className="p-8">Loading diagnostics...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Authentication Debug Information</h1>
      
      <div className="space-y-6">
        <div className="bg-gray-100 p-4 rounded">
          <h2 className="text-lg font-semibold mb-2">Environment Variables</h2>
          <pre className="text-sm">{JSON.stringify(debugInfo.envVars, null, 2)}</pre>
        </div>

        <div className="bg-gray-100 p-4 rounded">
          <h2 className="text-lg font-semibold mb-2">Client Creation</h2>
          <p className="text-sm">{debugInfo.clientCreated}</p>
        </div>

        <div className="bg-gray-100 p-4 rounded">
          <h2 className="text-lg font-semibold mb-2">Session Test</h2>
          <pre className="text-sm">{JSON.stringify(debugInfo.sessionTest, null, 2)}</pre>
        </div>

        <div className="bg-gray-100 p-4 rounded">
          <h2 className="text-lg font-semibold mb-2">Database Test</h2>
          <pre className="text-sm">{JSON.stringify(debugInfo.dbTest, null, 2)}</pre>
        </div>

        <div className="bg-gray-100 p-4 rounded">
          <h2 className="text-lg font-semibold mb-2">Auth Listener Test</h2>
          <pre className="text-sm">{JSON.stringify(debugInfo.authListener, null, 2)}</pre>
        </div>

        {debugInfo.generalError && (
          <div className="bg-red-100 p-4 rounded">
            <h2 className="text-lg font-semibold mb-2 text-red-800">General Error</h2>
            <p className="text-sm text-red-600">{debugInfo.generalError}</p>
          </div>
        )}
      </div>
    </div>
  );
}
