# Manager Role Implementation

This document outlines the changes needed to implement the manager role with merchandiser team assignments.

## Overview

The implementation adds a new "manager" role to the application that can manage a subset of merchandisers. Managers will only see data for the merchandisers assigned to them, while admins will continue to see all data.

## Database Changes

Apply the following SQL script to your Supabase database:

```sql
-- Run the migration script in migrations/manager_merchandiser_relation.sql
```

This script will:
1. Update the profiles table to ensure it allows the 'manager' role
2. Create a new `manager_managed_merchandisers` table to track which merchandisers are assigned to which manager
3. Add appropriate constraints and indexes
4. Create helper functions for manager creation and data access

## Files Changed/Added

1. **New Manager Creation UI**
   - Added `app/dashboard/salespeople/add/manager/page.tsx` for adding managers with team assignment

2. **API Endpoints**
   - Added `app/api/manager/route.ts` for manager creation
   - Updated `app/api/profiles/list/route.ts` to handle manager-based access control

3. **Team Management UI**
   - Added `app/dashboard/salespeople/manager/[id]/team/page.tsx` for managing a manager's team

4. **Sales Team UI Updates**
   - Updated `app/dashboard/salespeople/page.tsx` to add tab switching between managers and merchandisers
   - Added "Add Manager" option to the "Add New Member" dropdown

## How to Use

1. **Apply Database Changes**
   Run the SQL migration script in migrations/manager_merchandiser_relation.sql using the Supabase SQL Editor.

2. **Add Managers**
   - Go to the Sales Team page
   - Click "Add New Member" and select "Add Manager"
   - Fill in the manager's details and select which merchandisers they will manage

3. **Manage Teams**
   - Go to the Sales Team page
   - Switch to the "Managers" tab
   - Click the dropdown menu for a manager and select "Manage Team"
   - Add or remove merchandisers from the manager's team

## Access Control

- Admins can see and manage all merchandisers and managers
- Managers can only see and interact with the merchandisers assigned to them
- When a manager logs in, they will only see their assigned merchandisers in all parts of the application

## Testing

1. Create a new manager account
2. Assign some merchandisers to the manager
3. Login with the manager's credentials
4. Verify that only the assigned merchandisers are visible
5. Test all relevant features (visits, orders, etc.) to ensure proper access control

## Future Enhancements

1. Add manager dashboard with aggregate data from their team
2. Implement notifications for managers when their team members submit data
3. Allow managers to set targets and goals for their team members
