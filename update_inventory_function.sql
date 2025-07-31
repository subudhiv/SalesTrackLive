-- Create or replace the update_inventory function
CREATE OR REPLACE FUNCTION update_inventory(
  p_id UUID,
  p_batch_number VARCHAR,
  p_total_quantity INT,
  p_notes TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  v_count INT;
BEGIN
  -- Check if the record exists
  SELECT COUNT(*) INTO v_count FROM product_inventory WHERE id = p_id;
  
  IF v_count = 0 THEN
    RAISE EXCEPTION 'Inventory record with ID % not found', p_id;
  END IF;

  -- Update the record with minimal fields
  UPDATE product_inventory
  SET 
    batch_number = p_batch_number,
    total_quantity = p_total_quantity,
    notes = p_notes,
    updatedat = NOW()
  WHERE id = p_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error in update_inventory: %', SQLERRM;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 