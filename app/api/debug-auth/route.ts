import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';

export async function GET(req: NextRequest) {
  try {
    const debugInfo: any = {};
    
    // Check environment variables
    debugInfo.envVars = {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'SET' : 'NOT SET',
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'SET' : 'NOT SET',
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SET' : 'NOT SET',
    };

    // Test anon client
    try {
      const anonClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      
      const { data: anonData, error: anonError } = await anonClient
        .from('profiles')
        .select('count', { count: 'exact', head: true });
      
      debugInfo.anonClient = {
        success: !anonError,
        error: anonError?.message || null
      };
    } catch (err) {
      debugInfo.anonClient = {
        success: false,
        error: err instanceof Error ? err.message : String(err)
      };
    }

    // Test service client (if key exists)
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const serviceClient = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!
        );
        
        const { data: serviceData, error: serviceError } = await serviceClient
          .from('profiles')
          .select('count', { count: 'exact', head: true });
        
        debugInfo.serviceClient = {
          success: !serviceError,
          error: serviceError?.message || null
        };
      } catch (err) {
        debugInfo.serviceClient = {
          success: false,
          error: err instanceof Error ? err.message : String(err)
        };
      }
    } else {
      debugInfo.serviceClient = {
        success: false,
        error: 'SUPABASE_SERVICE_ROLE_KEY not set'
      };
    }

    return NextResponse.json(debugInfo);
  } catch (error) {
    return NextResponse.json({
      error: 'Debug failed',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}
