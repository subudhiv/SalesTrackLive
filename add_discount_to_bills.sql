-- Add discount column to bills table
ALTER TABLE bills 
ADD COLUMN discount DECIMAL(10,2) DEFAULT 0;
 
-- Add comment for documentation
COMMENT ON COLUMN bills.discount IS 'Discount amount applied to the bill'; 