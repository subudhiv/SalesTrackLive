import { useState, useEffect, useCallback, useMemo } from 'react';
import { createBrowserClient } from '@supabase/ssr';

interface UseOptimizedDataOptions<T> {
  queryKey: string;
  fetchFn: () => Promise<T>;
  dependencies?: any[];
  cacheTime?: number; // in milliseconds
  staleTime?: number; // in milliseconds
  enabled?: boolean;
}

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  isStale: boolean;
}

const cache = new Map<string, CacheEntry<any>>();

export function useOptimizedData<T>({
  queryKey,
  fetchFn,
  dependencies = [],
  cacheTime = 5 * 60 * 1000, // 5 minutes
  staleTime = 2 * 60 * 1000, // 2 minutes
  enabled = true
}: UseOptimizedDataOptions<T>) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!enabled) return;

    // Check cache first
    const cached = cache.get(queryKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < cacheTime && !cached.isStale) {
      setData(cached.data);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchFn();
      
      // Update cache
      cache.set(queryKey, {
        data: result,
        timestamp: now,
        isStale: false
      });

      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [queryKey, fetchFn, cacheTime, enabled]);

  // Memoize the fetch function to prevent unnecessary re-renders
  const memoizedFetchFn = useMemo(() => fetchFn, dependencies);

  useEffect(() => {
    fetchData();
  }, [fetchData, memoizedFetchFn]);

  // Function to invalidate cache
  const invalidateCache = useCallback(() => {
    cache.delete(queryKey);
  }, [queryKey]);

  // Function to mark cache as stale
  const markStale = useCallback(() => {
    const cached = cache.get(queryKey);
    if (cached) {
      cached.isStale = true;
    }
  }, [queryKey]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
    invalidateCache,
    markStale
  };
}

// Hook for paginated data
export function usePaginatedData<T>(
  queryKey: string,
  fetchFn: (page: number, limit: number) => Promise<{ data: T[]; total: number }>,
  pageSize: number = 10
) {
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const { data, isLoading, error, refetch } = useOptimizedData({
    queryKey: `${queryKey}-page-${page}`,
    fetchFn: () => fetchFn(page, pageSize),
    dependencies: [page, pageSize]
  });

  const totalPages = Math.ceil(total / pageSize);

  const goToPage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const nextPage = useCallback(() => {
    if (page < totalPages) {
      setPage(page + 1);
    }
  }, [page, totalPages]);

  const prevPage = useCallback(() => {
    if (page > 1) {
      setPage(page - 1);
    }
  }, [page]);

  return {
    data: data?.data || [],
    total: data?.total || 0,
    isLoading,
    error,
    page,
    totalPages,
    goToPage,
    nextPage,
    prevPage,
    refetch
  };
} 