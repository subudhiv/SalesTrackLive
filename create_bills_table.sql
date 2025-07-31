-- Create bills table to store automatically generated bills
CREATE TABLE IF NOT EXISTS bills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bill_number TEXT UNIQUE NOT NULL,
  order_id TEXT NOT NULL,
  order_type TEXT NOT NULL CHECK (order_type IN ('visit_order', 'direct_order')),
  store_id TEXT,
  store_name TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  store_address TEXT,
  store_gst TEXT,
  store_city TEXT,
  store_state TEXT,
  bill_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  due_date TIMESTAMP WITH TIME ZONE,
  subtotal DECIMAL(10,2) DEFAULT 0,
  discount DECIMAL(10,2) DEFAULT 0,
  cgst_amount DECIMAL(10,2) DEFAULT 0,
  sgst_amount DECIMAL(10,2) DEFAULT 0,
  total_gst DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) DEFAULT 0,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'overdue')),
  payment_method TEXT,
  notes TEXT,
  bill_items JSONB, -- Store the complete bill items as JSON
  company_details JSONB, -- Store company settings at time of bill generation
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  admin_id UUID REFERENCES profiles(id) ON DELETE CASCADE
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_bills_admin_id ON bills(admin_id);
CREATE INDEX IF NOT EXISTS idx_bills_order_id ON bills(order_id);
CREATE INDEX IF NOT EXISTS idx_bills_bill_date ON bills(bill_date);
CREATE INDEX IF NOT EXISTS idx_bills_payment_status ON bills(payment_status);

-- Add comments for documentation
COMMENT ON TABLE bills IS 'Stores automatically generated bills for all orders';
COMMENT ON COLUMN bills.bill_number IS 'Unique bill number generated for each bill';
COMMENT ON COLUMN bills.order_id IS 'Reference to the order (can be from visits or orders table)';
COMMENT ON COLUMN bills.order_type IS 'Type of order: visit_order (from visits table) or direct_order (from orders table)';
COMMENT ON COLUMN bills.bill_items IS 'JSON array containing all bill items with prices, quantities, GST details';
COMMENT ON COLUMN bills.discount IS 'Discount amount applied to the bill';
COMMENT ON COLUMN bills.company_details IS 'JSON object containing company settings at time of bill generation';

-- Create function to generate unique bill number
CREATE OR REPLACE FUNCTION generate_bill_number()
RETURNS TEXT AS $$
DECLARE
  bill_num TEXT;
  year_part TEXT;
  sequence_num INTEGER;
BEGIN
  -- Get current year
  year_part := EXTRACT(YEAR FROM NOW())::TEXT;
  
  -- Get the next sequence number for this year
  SELECT COALESCE(MAX(CAST(SUBSTRING(bill_number FROM 'BILL-' || year_part || '-([0-9]+)') AS INTEGER)), 0) + 1
  INTO sequence_num
  FROM bills
  WHERE bill_number LIKE 'BILL-' || year_part || '-%';
  
  -- Format: BILL-YYYY-XXXXX (5 digits)
  bill_num := 'BILL-' || year_part || '-' || LPAD(sequence_num::TEXT, 5, '0');
  
  RETURN bill_num;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically generate bill when order is created
CREATE OR REPLACE FUNCTION auto_generate_bill()
RETURNS TRIGGER AS $$
DECLARE
  bill_data JSONB;
  company_data JSONB;
  store_data JSONB;
  order_items_data JSONB;
  total_amount DECIMAL(10,2) := 0;
  subtotal_amount DECIMAL(10,2) := 0;
  discount_amount DECIMAL(10,2) := 0;
  total_gst_amount DECIMAL(10,2) := 0;
  cgst_amount DECIMAL(10,2) := 0;
  sgst_amount DECIMAL(10,2) := 0;
  customer_name TEXT := 'Walk-in Customer';
  customer_phone TEXT := 'N/A';
  store_address TEXT := '';
  store_gst TEXT := '';
  store_city TEXT := '';
  store_state TEXT := '';
  store_name TEXT := 'Unknown Store';
BEGIN
  -- Get company settings for the admin
  SELECT jsonb_build_object(
    'name', name,
    'logo', logo,
    'address', address,
    'city', city,
    'state', state,
    'postal_code', postal_code,
    'phone', phone,
    'email', email,
    'website', website,
    'gst', gst,
    'state_code', state_code,
    'bank_name', bank_name,
    'bank_account', bank_account,
    'bank_ifsc', bank_ifsc
  ) INTO company_data
  FROM company_settings
  WHERE admin_id = NEW.admin_id
  LIMIT 1;

  -- Handle different order types
  IF TG_TABLE_NAME = 'visits' THEN
    -- Order from visit questionnaire
    IF NEW.questionnaire_data IS NOT NULL THEN
      -- Extract order data from questionnaire
      SELECT jsonb_extract_path_text(NEW.questionnaire_data, 'order') INTO order_items_data;
      
      -- Extract store information
      SELECT 
        s.name,
        s.contactperson,
        s.contactnumber,
        s.address,
        s.store_gst,
        s.city,
        s.state
      INTO store_name, customer_name, customer_phone, store_address, store_gst, store_city, store_state
      FROM stores s
      WHERE s.id = NEW.storeid AND s.admin_id = NEW.admin_id;
      
      -- Calculate totals from order items
      IF order_items_data IS NOT NULL AND jsonb_typeof(order_items_data) = 'object' THEN
        SELECT 
          SUM(CAST(jsonb_extract_path_text(item, 'sale_price') AS DECIMAL(10,2)) * 
              CAST(jsonb_extract_path_text(item, 'quantity') AS INTEGER))
        INTO total_amount
        FROM jsonb_array_elements(order_items_data->'items') AS item;
        
        -- Calculate subtotal and GST (assuming 18% GST)
        subtotal_amount := total_amount / 1.18;
        total_gst_amount := total_amount - subtotal_amount;
        cgst_amount := total_gst_amount / 2;
        sgst_amount := total_gst_amount / 2;
        
        -- Get discount amount
        discount_amount := COALESCE(CAST(jsonb_extract_path_text(NEW.questionnaire_data, 'order', 'discount') AS DECIMAL(10,2)), 0);
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'orders' THEN
    -- Direct order from orders table
    -- Get store information
    SELECT 
      s.name,
      s.contactperson,
      s.contactnumber,
      s.address,
      s.store_gst,
      s.city,
      s.state
    INTO store_name, customer_name, customer_phone, store_address, store_gst, store_city, store_state
    FROM stores s
    WHERE s.id = NEW.storeid AND s.admin_id = NEW.admin_id;
    
    -- Get order items and calculate totals
    SELECT 
      jsonb_agg(
        jsonb_build_object(
          'product_name', p.name,
          'quantity', oi.quantity,
          'unit_price', oi.unit_price,
          'sale_price', oi.sale_price,
          'total', oi.quantity * oi.sale_price
        )
      ),
      SUM(oi.quantity * oi.sale_price)
    INTO order_items_data, total_amount
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = NEW.id;
    
    -- Calculate subtotal and GST (assuming 18% GST)
    subtotal_amount := total_amount / 1.18;
    total_gst_amount := total_amount - subtotal_amount;
    cgst_amount := total_gst_amount / 2;
    sgst_amount := total_gst_amount / 2;
    
    -- Get discount amount
    discount_amount := COALESCE(NEW.discount, 0);
  END IF;

  -- Insert the bill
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
  ) VALUES (
    generate_bill_number(),
    NEW.id,
    CASE WHEN TG_TABLE_NAME = 'visits' THEN 'visit_order' ELSE 'direct_order' END,
    NEW.storeid,
    store_name,
    customer_name,
    customer_phone,
    store_address,
    store_gst,
    store_city,
    store_state,
    NOW(),
    NOW() + INTERVAL '30 days', -- 30 days due date
    subtotal_amount,
    discount_amount,
    cgst_amount,
    sgst_amount,
    total_gst_amount,
    total_amount,
    'pending',
    CASE WHEN TG_TABLE_NAME = 'visits' THEN 
      COALESCE(jsonb_extract_path_text(NEW.questionnaire_data, 'order', 'paymentMethod'), 'cash')
    ELSE 
      NEW.payment_method 
    END,
    order_items_data,
    company_data,
    NEW.admin_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for both visits and orders tables
DROP TRIGGER IF EXISTS trigger_auto_generate_bill_visits ON visits;
CREATE TRIGGER trigger_auto_generate_bill_visits
  AFTER INSERT ON visits
  FOR EACH ROW
  WHEN (NEW.questionnaire_data IS NOT NULL AND jsonb_extract_path_text(NEW.questionnaire_data, 'order', 'items') IS NOT NULL)
  EXECUTE FUNCTION auto_generate_bill();

DROP TRIGGER IF EXISTS trigger_auto_generate_bill_orders ON orders;
CREATE TRIGGER trigger_auto_generate_bill_orders
  AFTER INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION auto_generate_bill();

-- Enable RLS
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own bills" ON bills
  FOR SELECT USING (auth.uid()::text = admin_id::text);

CREATE POLICY "Users can insert their own bills" ON bills
  FOR INSERT WITH CHECK (auth.uid()::text = admin_id::text);

CREATE POLICY "Users can update their own bills" ON bills
  FOR UPDATE USING (auth.uid()::text = admin_id::text);

CREATE POLICY "Users can delete their own bills" ON bills
  FOR DELETE USING (auth.uid()::text = admin_id::text); 