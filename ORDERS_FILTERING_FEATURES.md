# Orders Page Filtering Features

## Overview
The orders page now includes comprehensive filtering capabilities for both merchandisers and managers, allowing users to view orders based on specific team members or team leaders.

## New Filter Types

### 1. Merchandiser Filter
- **Purpose**: Filter orders by specific merchandiser/salesperson
- **Access**: Available to both admins and managers
- **Options**: 
  - "All Merchandisers" (default)
  - Individual merchandiser names
- **Behavior**: 
  - Admins see all merchandisers under their admin_id
  - Managers see only their assigned merchandisers

### 2. Manager Filter
- **Purpose**: Filter orders by specific manager's team
- **Access**: Available to both admins and managers
- **Options**:
  - "All Managers" (default)
  - Individual manager names
- **Behavior**:
  - Admins can filter by any manager to see their team's orders
  - Managers see "My Team" option to focus on their own team

## Filter Implementation

### State Management
```typescript
const [merchandiserFilter, setMerchandiserFilter] = useState<string>("all");
const [managerFilter, setManagerFilter] = useState<string>("all");
const [merchandisers, setMerchandisers] = useState<any[]>([]);
const [managers, setManagers] = useState<any[]>([]);
```

### Data Fetching
- **fetchFilters()**: Populates merchandiser and manager lists based on user role
- **Role-based Access**: 
  - Admins see all merchandisers and managers under their admin_id
  - Managers see only their assigned merchandisers and themselves

### Filter Application
Filters are applied in the `fetchOrders()` function:
1. **Merchandiser Filter**: Filters orders by `merchandiserid` field
2. **Manager Filter**: Filters orders by manager's team using `manager_managed_merchandisers` table

## UI Components

### Filter Dropdowns
- **Merchandiser Dropdown**: Shows all available merchandisers
- **Manager Dropdown**: Shows all available managers
- **Clear Filters Button**: Resets all filters to default values

### Filter Summary Display
- **Location**: Above each tab's order table
- **Content**: Shows active filters with visual indicators
- **Format**: Blue-tinted badges showing current filter states
- **Visibility**: Only appears when filters are active

### Filter States
```typescript
// Example filter summary display
<Active Filters:>
  <Merchandiser: John Doe>
  <Manager: Sarah Smith>
  <Payment: paid>
  <Search: "store">
  <Date: Jan 15, 2024 - Jan 20, 2024>
```

## User Experience Features

### 1. Real-time Filtering
- Filters apply immediately when selected
- No need to click "Apply" button
- Orders refresh automatically

### 2. Visual Feedback
- Filter buttons show current selection
- Clear filters button appears when filters are active
- Filter summary shows all active filters

### 3. Responsive Design
- Filter dropdowns adapt to content
- Mobile-friendly filter layout
- Consistent styling across all tabs

## Technical Details

### Filter Logic
```typescript
// Apply merchandiser filter
if (merchandiserFilter && merchandiserFilter !== 'all') {
  filteredData = filteredData.filter(order => 
    order.merchandiserid === merchandiserFilter
  );
}

// Apply manager filter
if (managerFilter && managerFilter !== 'all') {
  const { data: managedMerchandisers } = await supabaseClient
    .from('manager_managed_merchandisers')
    .select('merchandiser_id')
    .eq('manager_id', managerFilter);
  
  if (managedMerchandisers && managedMerchandisers.length > 0) {
    const merchandiserIds = managedMerchandisers.map(mm => mm.merchandiser_id);
    filteredData = filteredData.filter(order => 
      order.merchandiserid && merchandiserIds.includes(order.merchandiserid)
    );
  }
}
```

### Performance Considerations
- Filters are applied server-side where possible
- Efficient database queries using `IN` clauses
- Minimal re-renders with proper state management

## Use Cases

### For Admins
1. **Team Management**: Filter orders by specific manager to review team performance
2. **Individual Tracking**: Filter by specific merchandiser to monitor sales performance
3. **Performance Analysis**: Compare different teams and individuals

### For Managers
1. **Team Focus**: Filter to see only their team's orders
2. **Individual Support**: Filter by specific team member to provide targeted assistance
3. **Performance Review**: Analyze team member performance individually

## Future Enhancements

### 1. Advanced Filtering
- Date range filters for specific periods
- Amount range filters for order values
- Status-based filtering combinations

### 2. Saved Filters
- Save frequently used filter combinations
- Quick access to common filter sets
- Filter presets for different use cases

### 3. Export Functionality
- Export filtered results to CSV/Excel
- Filter-based reporting
- Scheduled filter reports

## Conclusion

The new filtering system provides powerful and intuitive ways to analyze order data by team structure. It maintains the existing role-based access control while adding granular filtering capabilities that enhance both administrative oversight and team management effectiveness.

The implementation follows best practices for performance, user experience, and maintainability, making it easy for users to quickly find the specific order data they need.

