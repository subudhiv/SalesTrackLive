import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  try {
    // Create a response that we can modify
    let response = NextResponse.next();
    
    // Create a Supabase client for the middleware using the new SSR package
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get: (name) => request.cookies.get(name)?.value,
          set: (name, value, options) => {
            request.cookies.set({
              name,
              value,
              ...options,
            });
            response = NextResponse.next({
              request,
            });
            response.cookies.set({
              name,
              value,
              ...options,
            });
          },
          remove: (name, options) => {
            request.cookies.set({
              name,
              value: '',
              ...options,
            });
            response = NextResponse.next({
              request,
            });
            response.cookies.set({
              name,
              value: '',
              ...options,
            });
          },
        },
      }
    );
    
    // Check if we have a session
    const { data: { session } } = await supabase.auth.getSession();
    const path = request.nextUrl.pathname;
    
    // Authentication logic
    const isAuthPage = path === '/auth';
    const isLandingPage = path === '/landing';
    const isApiRoute = path.startsWith('/api/');
    const isDashboardRoute = path.startsWith('/dashboard');
    
    // Redirect unauthenticated users away from protected routes
    if (isDashboardRoute && !session) {
      console.log('Redirecting unauthenticated user from dashboard to auth');
      return NextResponse.redirect(new URL('/auth', request.url));
    }
    
    // Redirect authenticated users away from auth page
    if (isAuthPage && session) {
      console.log('Redirecting authenticated user from auth to dashboard');
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    
    // Special case for root path
    if (path === '/') {
      console.log('Redirecting from root to landing page');
      return NextResponse.redirect(new URL('/landing', request.url));
    }
    
    // Allow API routes to handle their own auth
    if (isApiRoute || isLandingPage) {
      return response;
    }
    
    // For all other requests, continue
    return response;
  } catch (error) {
    console.error('Middleware error:', error);
    
    // In case of error, let the request through
    // The app's client-side auth logic will handle redirects
    return NextResponse.next();
  }
}

// Match all routes
export const config = {
  matcher: [
    // Skip static file paths
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}; 