-- Set user roles for testing Timeline Events
-- Run this in Supabase SQL editor after creating your account

-- 1. First, check your user ID
-- Replace 'your-email@example.com' with your actual email
SELECT id, email, role FROM users WHERE email = 'your-email@example.com';

-- 2. Set your role to admin (replace the UUID with your actual user ID)
-- You can get your user ID from the query above
UPDATE users 
SET role = 'admin' 
WHERE email = 'your-email@example.com';

-- Alternative: Update by user ID directly
-- UPDATE users SET role = 'admin' WHERE id = 'your-user-uuid-here';

-- 3. Verify the change
SELECT id, email, role, location_id FROM users WHERE email = 'your-email@example.com';

-- Available roles:
-- 'admin' - Can create events, see all privacy levels, manage everything
-- 'volunteer' - Can create events, see public + private (not sensitive)
-- 'vet' - Can create events, see public + private, medical focus
-- 'viewer' - Can only see public events, cannot create

-- Note: Make sure your user also has a location_id set for the location filtering to work
-- If location_id is NULL, you can set it like this:
-- UPDATE users SET location_id = (SELECT id FROM locations LIMIT 1) WHERE email = 'your-email@example.com';