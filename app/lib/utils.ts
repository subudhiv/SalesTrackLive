import { ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { supabase } from "@/app/lib/supabase"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Get the current authenticated user ID
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.user?.id || null;
  } catch (error) {
    console.error('Error getting current user ID:', error);
    return null;
  }
}

/**
 * Ensure a column exists in a table and add it if it doesn't
 * @param tableName The table to check
 * @param columnName The column to check for
 * @param columnType The SQL type for the column if it needs to be added
 * @param reference Optional reference constraint (e.g. "REFERENCES auth.users(id)")
 */
export async function ensureColumnExists(
  tableName: string, 
  columnName: string, 
  columnType: string,
  reference?: string
): Promise<boolean> {
  try {
    // Check if column exists
    const { data, error } = await supabase.rpc('column_exists', {
      p_table: tableName,
      p_column: columnName
    });
    
    if (error) {
      console.error(`Error checking if column ${columnName} exists in ${tableName}:`, error);
      return false;
    }
    
    // If column doesn't exist, add it
    if (!data) {
      const referenceClause = reference ? ` ${reference}` : '';
      const { error: alterError } = await supabase.rpc('execute_sql', {
        sql: `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnType}${referenceClause};`
      });
      
      if (alterError) {
        console.error(`Error adding column ${columnName} to ${tableName}:`, alterError);
        return false;
      }
      
      console.log(`Added column ${columnName} to ${tableName}`);
    }
    
    return true;
  } catch (error) {
    console.error(`Exception ensuring column ${columnName} exists in ${tableName}:`, error);
    return false;
  }
}

/**
 * Add admin_id filter to any Supabase query
 * This ensures proper multi-tenant data isolation
 * @param query The Supabase query to extend
 * @returns The query with admin_id filter added
 */
export async function withAdminFilter(query: any) {
  const currentUserId = await getCurrentUserId();
  
  if (!currentUserId) {
    throw new Error("User is not authenticated");
  }
  
  return query.eq('admin_id', currentUserId);
}

/**
 * Prepare data for insert by adding admin_id
 * @param data The data object to prepare
 * @returns The data with admin_id added
 */
export async function prepareDataWithAdminId(data: any) {
  const currentUserId = await getCurrentUserId();
  
  if (!currentUserId) {
    throw new Error("User is not authenticated");
  }
  
  return {
    ...data,
    admin_id: currentUserId
  };
} 