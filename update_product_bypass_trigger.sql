-- Function to update a product bypassing triggers
CREATE OR REPLACE FUNCTION update_product_bypass_trigger(
  p_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_mrp NUMERIC,
  p_category TEXT,
  p_sku TEXT,
  p_hsn_code VARCHAR(50),
  p_gst_percentage DECIMAL(5,2),
  p_max_discount NUMERIC,
  p_image TEXT,
  p_is_active BOOLEAN
) RETURNS SETOF products AS $$
BEGIN
  -- Direct SQL update bypassing the trigger
  UPDATE products 
  SET 
    name = p_name,
    description = p_description,
    mrp = p_mrp,
    category = p_category,
    sku = p_sku,
    hsn_code = p_hsn_code,
    gst_percentage = p_gst_percentage,
    max_discount = p_max_discount,
    image = p_image,
    is_active = p_is_active,
    updatedat = NOW()
  WHERE id = p_id;
  
  -- Return the updated product
  RETURN QUERY SELECT * FROM products WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 