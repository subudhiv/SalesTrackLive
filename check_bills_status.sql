-- Check if bills table exists and has data
SELECT 
  'Bills table status' as check_type,
  COUNT(*) as total_bills,
  COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_bills,
  COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as paid_bills,
  COUNT(CASE WHEN payment_status = 'overdue' THEN 1 END) as overdue_bills
FROM bills;

-- Check if discount column exists
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'bills' 
AND column_name = 'discount';

-- Check sample bill data
SELECT 
  id,
  bill_number,
  order_id,
  order_type,
  store_name,
  customer_name,
  total_amount,
  payment_status,
  created_at
FROM bills 
LIMIT 5; 