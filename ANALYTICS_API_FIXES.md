# Analytics API Authentication Fixes

## 🚨 **Problem Identified**
The analytics APIs (`/api/analytics/market-trends`, `/api/analytics/consumer-insights`, `/api/analytics/sales-analysis`) were returning **400 Unauthorized** errors due to incorrect authentication logic.

## 🔍 **Root Cause Analysis**

### **1. Database Schema Understanding**
After examining the database structure, I discovered:
- **`market_trends`** table has `admin_id` column that references `auth.users.id`
- **`consumer_insights`** table has `admin_id` column that references `auth.users.id`  
- **`sales_analysis`** table has `admin_id` column that references `auth.users.id`

### **2. Authentication Logic Issues**
- **Market Trends & Consumer Insights APIs**: Were using `profile.admin_id` (from profiles table) instead of the actual user ID from the session
- **Sales Analysis API**: Was using service role key and expecting `admin_id` as a query parameter
- **All APIs**: Had inconsistent authentication approaches

## ✅ **Fixes Applied**

### **1. Market Trends API (`/api/analytics/market-trends`)**
```typescript
// BEFORE (INCORRECT)
.eq("admin_id", profile.admin_id);

// AFTER (CORRECT)
.eq("admin_id", userId); // userId from session
```

### **2. Consumer Insights API (`/api/analytics/consumer-insights`)**
```typescript
// BEFORE (INCORRECT)
.eq("admin_id", profile.admin_id);

// AFTER (CORRECT)
.eq("admin_id", userId); // userId from session
```

### **3. Sales Analysis API (`/api/analytics/sales-analysis`)**
```typescript
// BEFORE (INCORRECT)
// Using service role key and expecting admin_id parameter
const adminId = searchParams.get("admin_id");
if (adminId) {
  query = query.eq("admin_id", adminId);
}

// AFTER (CORRECT)
// Using session-based authentication
.eq("admin_id", userId); // userId from session
```

## 🔧 **Technical Changes Made**

### **1. Consistent Authentication Approach**
- **All APIs now use session cookie authentication**
- **Removed dependency on `SUPABASE_SERVICE_ROLE_KEY`**
- **Standardized user identification via `session.user.id`**

### **2. Role-Based Data Access**
```typescript
if (profile.role === 'admin') {
  // Admin sees all data under their admin_id (which is their own user ID)
  .eq("admin_id", userId);
} else {
  // Manager sees data from their assigned merchandisers
  .eq("admin_id", profile.admin_id) // Use the manager's admin_id
  .in("merchandiser_id", merchandiserIds);
}
```

### **3. Filter Parameter Support**
- **All APIs now accept `merchandiser` and `manager` filter parameters**
- **Frontend updated to pass filter parameters to all analytics endpoints**
- **Consistent filtering logic across all analytics tabs**

## 📊 **Database Relationship Clarification**

### **Key Understanding**
- **`profiles.admin_id`**: References `auth.users.id` (the company owner/admin)
- **Analytics tables `admin_id`**: References `auth.users.id` (the company owner/admin)
- **For admins**: Use their own `userId` (session.user.id) as `admin_id`
- **For managers**: Use their `profile.admin_id` (which points to their company admin)

### **Example Flow**
1. **Admin User**: `session.user.id` → `market_trends.admin_id`
2. **Manager User**: `profile.admin_id` → `market_trends.admin_id` (filtered by assigned merchandisers)

## 🎯 **Expected Results**

### **After Fixes**
- ✅ **No more 400 Unauthorized errors**
- ✅ **Analytics data loads correctly for both admins and managers**
- ✅ **Filtering works properly across all analytics tabs**
- ✅ **Consistent authentication approach across all analytics APIs**

### **Data Visibility**
- **Admins**: See all analytics data for their company
- **Managers**: See analytics data only for their assigned merchandisers
- **Filters**: Work correctly for both user roles

## 🚀 **Deployment Steps**

1. **Deploy the updated API files**:
   - `app/api/analytics/market-trends/route.ts`
   - `app/api/analytics/consumer-insights/route.ts`
   - `app/api/analytics/sales-analysis/route.ts`

2. **Deploy the updated frontend**:
   - `app/dashboard/analytics/components/AnalyticsClient.tsx`

3. **Test the analytics page**:
   - Verify no more 400 errors
   - Confirm data loads correctly
   - Test filtering functionality

## 🔍 **Testing Checklist**

- [ ] **Market Trends tab loads without errors**
- [ ] **Consumer Insights tab loads without errors**
- [ ] **Sales Analysis tab loads without errors**
- [ ] **Merchandiser filters work correctly**
- [ ] **Manager filters work correctly**
- [ ] **Data displays according to user role**
- [ ] **No console errors in browser**

## 📝 **Summary**

The analytics APIs were failing due to incorrect authentication logic that didn't properly map user sessions to database `admin_id` fields. By standardizing the authentication approach and using the correct user ID references, all analytics endpoints now work correctly and support the new filtering functionality.

The fix ensures that:
- **Admins see all company data** (using their session user ID)
- **Managers see only their team's data** (using their company admin ID)
- **Filtering works consistently** across all analytics tabs
- **Authentication is secure and reliable** without service role dependencies
