-- Generate bills safely - only for orders that don't already have bills
-- This prevents duplicate bill generation

-- First, generate bills for existing orders from the orders table (only if no bill exists)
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
  o.id::text,
  'direct_order',
  o.storeid,
  COALESCE(s.name, 'Unknown Store'),
  COALESCE(s.contactperson, 'Walk-in Customer'),
  COALESCE(s.contactnumber, 'N/A'),
  COALESCE(s.address, ''),
  COALESCE(s.store_gst, ''),
  COALESCE(s.city, ''),
  COALESCE(s.state, ''),
  o.createdat,
  o.createdat + INTERVAL '30 days',
  COALESCE(o.totalamount / 1.18, 0), -- Calculate subtotal (assuming 18% GST)
  COALESCE((o.totalamount - (o.totalamount / 1.18)) / 2, 0), -- CGST (9%)
  COALESCE((o.totalamount - (o.totalamount / 1.18)) / 2, 0), -- SGST (9%)
  COALESCE(o.totalamount - (o.totalamount / 1.18), 0), -- Total GST
  COALESCE(o.totalamount, 0),
  CASE 
    WHEN o.payment_status = 'paid' THEN 'paid'
    ELSE 'pending'
  END,
  COALESCE(o.payment_method, 'cash'),
  (
    SELECT jsonb_agg(
      jsonb_build_object(
        'product_name', COALESCE(p.name, 'Product'),
        'quantity', oi.quantity,
        'unit_price', oi.unit_price,
        'sale_price', oi.sale_price,
        'total', oi.quantity * oi.sale_price
      )
    )
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = o.id
  ),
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
    WHERE cs.admin_id = o.admin_id
    LIMIT 1
  ),
  o.admin_id
FROM orders o
LEFT JOIN stores s ON s.id = o.storeid AND s.admin_id = o.admin_id
WHERE NOT EXISTS (
  SELECT 1 FROM bills b WHERE b.order_id = o.id::text AND b.order_type = 'direct_order'
);

-- Now generate bills ONLY for visits that have actual orders (only if no bill exists)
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