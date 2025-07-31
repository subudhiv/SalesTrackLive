// Types for Supabase tables
export type LocationEvent = {
  id: string;
  merchandiser_id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  synced: boolean;
  uploaded_at?: string;
  created_at?: string;
  updated_at?: string;
  admin_id?: string;
};

export type MerchandiserStatus = {
  id: string;
  merchandiser_id: string;
  first_login_date?: string;
  stores_assigned_date?: string;
  is_active: boolean;
  current_session_id?: string;
  last_location_latitude?: number;
  last_location_longitude?: number;
  last_location_timestamp?: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type ExpenseCategory = {
  id: string;
  name: string;
  description?: string;
  is_active: boolean;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type Expense = {
  id: string;
  merchandiser_id: string;
  date: string;
  amount: number;
  category_id?: string;
  description: string;
  status: string;
  receipts?: any;
  notes?: string;
  createdat?: string;
  updatedat?: string;
  custom_reason?: string;
  admin_id?: string;
};

export type ExpenseApproval = {
  id: string;
  expense_id: string;
  approver_id: string;
  status: string;
  comments?: string;
  approved_at?: string;
  createdat?: string;
  admin_id?: string;
};

export type Announcement = {
  id: string;
  title: string;
  message: string;
  priority?: string;
  target_role?: string;
  created_by: string;
  is_active: boolean;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type AnnouncementRead = {
  id: string;
  announcement_id: string;
  user_id: string;
  read_at: string;
  admin_id?: string;
};

export type LeaveRequest = {
  id: string;
  merchandiser_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  is_emergency: boolean;
  notes?: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type LeaveApproval = {
  id: string;
  leave_request_id: string;
  approver_id: string;
  status: string;
  comments?: string;
  approved_at?: string;
  createdat?: string;
  admin_id?: string;
};

export type IssueReport = {
  id: string;
  merchandiser_id: string;
  title: string;
  description: string;
  category?: string;
  priority: string;
  status: string;
  resolved_by?: string;
  resolved_at?: string;
  resolution_notes?: string;
  createdat?: string;
  updatedat?: string;
  attachments?: string;
  admin_id?: string;
};

export type MerchandiserAttendance = {
  id: string;
  merchandiser_id: string;
  login_date: string;
  login_time: string;
  logout_time?: string;
  total_hours?: number;
  total_distance_km?: number;
  stores_visited?: number;
  status: string;
  notes?: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type MerchandiserSession = {
  id: string;
  merchandiser_id: string;
  login_time: string;
  logout_time?: string;
  total_distance_km?: number;
  stores_visited?: number;
  session_duration_min?: number;
  data_usage_mb?: number;
  status: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type SalesAnalysis = {
  id: string;
  merchandiser_id: string;
  analysis_note: string;
  top_performing_products: string;
  improvement_suggestions: string;
  timestamp: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type MarketTrend = {
  id: string;
  merchandiser_id: string;
  category: string;
  title: string;
  description: string;
  source?: string;
  timestamp: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};

export type ConsumerInsight = {
  id: string;
  merchandiser_id: string;
  title: string;
  description: string;
  action?: string;
  source?: string;
  timestamp: string;
  createdat?: string;
  updatedat?: string;
  admin_id?: string;
};
