-- Generate bills ONLY for visits that have actual orders
-- This script will create bills only for visits where questionnaire_data contains order items
-- NO direct orders - only visit orders

-- Generate bills ONLY for visits that have actual orders (only if no bill exists)
INSERT INTO bills (
  bill_number,
  order_id,
  order_type,
  store_id,
  store_name,
  customer_name,
  customer_phone,
  store_address,
  store_gst,
  store_city,
  store_state,
  bill_date,
  due_date,
  subtotal,
  discount,
  cgst_amount,
  sgst_amount,
  total_gst,
  total_amount,
  payment_status,
  payment_method,
  bill_items,
  company_details,
  admin_id
)
SELECT 
  generate_bill_number(),
  v.id::text,
  'visit_order',
  v.storeid,
  COALESCE(s.name, 'Unknown Store'),
  COALESCE(s.contactperson, 'Walk-in Customer'),
  COALESCE(s.contactnumber, 'N/A'),
  COALESCE(s.address, ''),
  COALESCE(s.store_gst, ''),
  COALESCE(s.city, ''),
  COALESCE(s.state, ''),
  v.createdat,
  v.createdat + INTERVAL '30 days',
  COALESCE(
    (SELECT SUM(CAST(jsonb_extract_path_text(item, 'sale_price') AS DECIMAL(10,2)) * 
                CAST(jsonb_extract_path_text(item, 'quantity') AS INTEGER)) / 1.18
     FROM jsonb_array_elements(v.questionnaire_data->'order'->'items') AS item), 0
  ),
  COALESCE(
    jsonb_extract_path_text(v.questionnaire_data, 'order', 'discount')::DECIMAL(10,2), 0
  ),
  COALESCE(
    (SELECT SUM(CAST(jsonb_extract_path_text(item, 'sale_price') AS DECIMAL(10,2)) * 
                CAST(jsonb_extract_path_text(item, 'quantity') AS INTEGER)) / 1.18 * 0.09
     FROM jsonb_array_elements(v.questionnaire_data->'order'->'items') AS item), 0
  ),
  COALESCE(
    (SELECT SUM(CAST(jsonb_extract_path_text(item, 'sale_price') AS DECIMAL(10,2)) * 
                CAST(jsonb_extract_path_text(item, 'quantity') AS INTEGER)) / 1.18 * 0.09
     FROM jsonb_array_elements(v.questionnaire_data->'order'->'items') AS item), 0
  ),
  COALESCE(
    (SELECT SUM(CAST(jsonb_extract_path_text(item, 'sale_price') AS DECIMAL(10,2)) * 
                CAST(jsonb_extract_path_text(item, 'quantity') AS INTEGER)) / 1.18 * 0.18
     FROM jsonb_array_elements(v.questionnaire_data->'order'->'items') AS item), 0
  ),
  COALESCE(
    (SELECT SUM(CAST(jsonb_extract_path_text(item, 'sale_price') AS DECIMAL(10,2)) * 
                CAST(jsonb_extract_path_text(item, 'quantity') AS INTEGER))
     FROM jsonb_array_elements(v.questionnaire_data->'order'->'items') AS item), 0
  ),
  'pending',
  COALESCE(jsonb_extract_path_text(v.questionnaire_data, 'order', 'paymentMethod'), 'cash'),
  v.questionnaire_data->'order',
  (
    SELECT jsonb_build_object(
      'name', COALESCE(cs.name, ''),
      'logo', COALESCE(cs.logo, ''),
      'address', COALESCE(cs.address, ''),
      'city', COALESCE(cs.city, ''),
      'state', COALESCE(cs.state, ''),
      'postal_code', COALESCE(cs.postal_code, ''),
      'phone', COALESCE(cs.phone, ''),
      'email', COALESCE(cs.email, ''),
      'website', COALESCE(cs.website, ''),
      'gst', COALESCE(cs.gst, ''),
      'state_code', COALESCE(cs.state_code, ''),
      'bank_name', COALESCE(cs.bank_name, ''),
      'bank_account', COALESCE(cs.bank_account, ''),
      'bank_ifsc', COALESCE(cs.bank_ifsc, '')
    )
    FROM company_settings cs
    WHERE cs.admin_id = v.admin_id
    LIMIT 1
  ),
  v.admin_id
FROM visits v
LEFT JOIN stores s ON s.id = v.storeid AND s.admin_id = v.admin_id
WHERE 
  v.questionnaire_data IS NOT NULL 
  AND jsonb_extract_path_text(v.questionnaire_data, 'order', 'items') IS NOT NULL
  AND jsonb_array_length(v.questionnaire_data->'order'->'items') > 0
  AND NOT EXISTS (
    SELECT 1 FROM bills b WHERE b.order_id = v.id::text AND b.order_type = 'visit_order'
  );

-- Show summary of generated bills
SELECT 
  'Total bills generated' as summary,
  COUNT(*) as count
FROM bills; 