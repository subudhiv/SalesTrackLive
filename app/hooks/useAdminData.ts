"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/app/lib/supabase';
import { getCurrentUserId } from '@/app/lib/utils';

/**
 * A hook to fetch data filtered by admin_id for proper multi-tenant isolation
 * 
 * @param tableName The name of the table to query
 * @param options Additional query options
 * @returns Object with data, loading state, and error information
 */
export function useAdminData(
  tableName: string, 
  options: {
    select?: string;
    filter?: Record<string, any>;
    limit?: number;
    offset?: number;
    order?: { column: string; ascending?: boolean };
    relationships?: Record<string, string>;
  } = {}
) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Get the current user ID on mount
  useEffect(() => {
    async function getUserId() {
      const id = await getCurrentUserId();
      setUserId(id);
    }
    getUserId();
  }, []);

  // Fetch data when userId is available
  useEffect(() => {
    if (!userId) return;

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        // Start building the query
        let query = supabase
          .from(tableName)
          .select(options.select || '*');

        // Add admin_id filter for multi-tenant isolation
        query = query.eq('admin_id', userId);

        // Apply additional filters
        if (options.filter) {
          Object.entries(options.filter).forEach(([key, value]) => {
            query = query.eq(key, value);
          });
        }

        // Apply ordering
        if (options.order) {
          query = query.order(options.order.column, {
            ascending: options.order.ascending ?? true
          });
        }

        // Apply pagination
        if (options.limit) {
          query = query.limit(options.limit);
        }

        if (options.offset) {
          query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
        }

        // Execute the query
        const { data: result, error: queryError } = await query;

        if (queryError) {
          throw queryError;
        }

        setData(result || []);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error occurred'));
        console.error(`Error fetching data from ${tableName}:`, err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [tableName, userId, options.select, options.limit, options.offset]);

  // Function to refresh data
  const refreshData = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      let query = supabase
        .from(tableName)
        .select(options.select || '*')
        .eq('admin_id', userId);

      if (options.filter) {
        Object.entries(options.filter).forEach(([key, value]) => {
          query = query.eq(key, value);
        });
      }

      if (options.order) {
        query = query.order(options.order.column, {
          ascending: options.order.ascending ?? true
        });
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
      }

      const { data: result, error: queryError } = await query;

      if (queryError) {
        throw queryError;
      }

      setData(result || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error occurred'));
      console.error(`Error refreshing data from ${tableName}:`, err);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, refreshData };
} 