-- Migration script to implement manager-merchandiser relationship

-- 1. Ensure profiles table allows 'manager' role
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS role_check;

ALTER TABLE public.profiles 
ADD CONSTRAINT role_check 
CHECK (role = ANY (ARRAY['merchandiser'::text, 'distributor'::text, 'manager'::text, 'admin'::text]));

-- 2. Create manager_managed_merchandisers table
CREATE TABLE IF NOT EXISTS public.manager_managed_merchandisers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  merchandiser_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT unique_manager_merchandiser UNIQUE (manager_id, merchandiser_id)
);

-- Add role-based constraints (these can be disabled if they cause issues)
ALTER TABLE public.manager_managed_merchandisers 
ADD CONSTRAINT manager_role_check 
CHECK (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = manager_id AND role = 'manager'
));

ALTER TABLE public.manager_managed_merchandisers 
ADD CONSTRAINT merchandiser_role_check 
CHECK (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = merchandiser_id AND role = 'merchandiser'
));

-- 3. Enable Row Level Security
ALTER TABLE public.manager_managed_merchandisers ENABLE ROW LEVEL SECURITY;

-- Policy for admins to manage all relationships
CREATE POLICY admin_all_access ON public.manager_managed_merchandisers
  FOR ALL 
  USING (auth.uid() = admin_id);

-- Policy for managers to view their merchandisers
CREATE POLICY manager_view_access ON public.manager_managed_merchandisers
  FOR SELECT
  USING (auth.uid() IN (
    SELECT id FROM public.profiles WHERE id = manager_id
  ));

-- 4. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_manager_merchandiser ON public.manager_managed_merchandisers(manager_id, merchandiser_id);
CREATE INDEX IF NOT EXISTS idx_merchandiser_manager ON public.manager_managed_merchandisers(merchandiser_id);

-- 5. Create a stored procedure to manage manager creation with team in a transaction
CREATE OR REPLACE FUNCTION create_manager_with_team(
  p_fullname TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_region TEXT,
  p_role TEXT,
  p_admin_id UUID,
  p_address TEXT,
  p_city TEXT,
  p_state TEXT,
  p_postal_code TEXT,
  p_experience_years TEXT,
  p_education TEXT,
  p_assigned_area TEXT,
  p_transport_mode TEXT,
  p_bank_details TEXT,
  p_emergency_contact TEXT,
  p_notes TEXT,
  p_access_code TEXT,
  p_merchandiser_ids UUID[]
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_manager_id UUID;
  v_result JSONB;
  v_merchandiser_id UUID;
BEGIN
  -- Check if the email already exists
  IF EXISTS (SELECT 1 FROM profiles WHERE email = p_email) THEN
    RAISE EXCEPTION 'A user with email % already exists', p_email;
  END IF;

  -- Check if all merchandiser IDs exist and have role 'merchandiser'
  FOR v_merchandiser_id IN SELECT unnest(p_merchandiser_ids) LOOP
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = v_merchandiser_id AND role = 'merchandiser') THEN
      RAISE EXCEPTION 'Invalid merchandiser ID provided: %', v_merchandiser_id;
    END IF;
  END LOOP;

  -- Create the manager profile
  INSERT INTO profiles (
    fullname,
    email,
    phone,
    region,
    role,
    admin_id,
    address,
    city,
    state,
    postal_code,
    experience_years,
    education,
    assigned_area,
    transport_mode,
    bank_details,
    emergency_contact,
    notes,
    access_code,
    createdat,
    updatedat
  ) VALUES (
    p_fullname,
    p_email,
    p_phone,
    p_region,
    p_role,
    p_admin_id,
    p_address,
    p_city,
    p_state,
    p_postal_code,
    p_experience_years,
    p_education,
    p_assigned_area,
    p_transport_mode,
    p_bank_details,
    p_emergency_contact,
    p_notes,
    p_access_code,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_manager_id;

  -- Create relationships between manager and merchandisers
  INSERT INTO manager_managed_merchandisers (
    manager_id,
    merchandiser_id,
    admin_id,
    assigned_at,
    created_at,
    updated_at
  )
  SELECT
    v_manager_id,
    unnest(p_merchandiser_ids),
    p_admin_id,
    NOW(),
    NOW(),
    NOW();

  -- Prepare result
  SELECT jsonb_build_object(
    'manager', row_to_json(p)::jsonb,
    'managed_merchandisers', (
      SELECT jsonb_agg(row_to_json(m))
      FROM profiles m
      WHERE m.id = ANY(p_merchandiser_ids)
    )
  )
  INTO v_result
  FROM profiles p
  WHERE p.id = v_manager_id;

  RETURN v_result;
END;
$$;

-- 6. Create a function to filter profiles for managers
CREATE OR REPLACE FUNCTION get_profiles_for_user(user_id UUID, filter_role TEXT DEFAULT NULL)
RETURNS SETOF profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_role TEXT;
    v_profile_id UUID;
BEGIN
    -- Get the user's role and profile ID
    SELECT role, id INTO v_role, v_profile_id
    FROM profiles
    WHERE id = user_id OR auth.uid() = user_id
    LIMIT 1;

    IF v_role IS NULL THEN
        RETURN;
    END IF;

    -- Admin sees all profiles under their admin_id
    IF v_role = 'admin' THEN
        RETURN QUERY
        SELECT p.*
        FROM profiles p
        WHERE p.admin_id = auth.uid()
        AND (filter_role IS NULL OR p.role = filter_role);
    
    -- Manager sees only assigned merchandisers
    ELSIF v_role = 'manager' THEN
        -- Only allow managers to see merchandisers
        IF filter_role IS NOT NULL AND filter_role != 'merchandiser' THEN
            RETURN;
        END IF;
        
        RETURN QUERY
        SELECT p.*
        FROM profiles p
        JOIN manager_managed_merchandisers mmm ON p.id = mmm.merchandiser_id
        WHERE mmm.manager_id = v_profile_id
        AND p.role = 'merchandiser';
    
    -- Other roles don't see any profiles
    ELSE
        RETURN;
    END IF;
END;
$$;
