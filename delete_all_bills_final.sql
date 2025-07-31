-- Delete ALL bills to start completely fresh
DELETE FROM bills;
 
-- Verify deletion
SELECT 'Bills deleted' as status, COUNT(*) as remaining_bills FROM bills; 