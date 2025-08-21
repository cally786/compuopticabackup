-- CompuÓptica User Management Schema
-- This migration creates the complete user management system with profiles, roles, and authentication

-- Create user roles enum
CREATE TYPE user_role AS ENUM ('admin', 'logistics', 'customer', 'guest');

-- User profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS user_profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    first_name text NOT NULL,
    last_name text NOT NULL,
    phone text,
    birth_date date,
    gender text CHECK (gender IN ('masculino', 'femenino', 'otro')),
    avatar_url text,
    role user_role NOT NULL DEFAULT 'customer',
    preferences jsonb DEFAULT '{
        "newsletter": true,
        "promotions": true,
        "language": "es"
    }'::jsonb,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_created_at ON user_profiles(created_at);
CREATE INDEX IF NOT EXISTS idx_user_profiles_updated_at ON user_profiles(updated_at);

-- Enable RLS on user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles

-- Users can read their own profile
CREATE POLICY "Users can read own profile" ON user_profiles
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile (except role)
CREATE POLICY "Users can update own profile" ON user_profiles
    FOR UPDATE USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id AND 
        role = (SELECT role FROM user_profiles WHERE id = auth.uid())
    );

-- Admins can read all profiles
CREATE POLICY "Admins can read all profiles" ON user_profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Admins can update any profile
CREATE POLICY "Admins can update any profile" ON user_profiles
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Service role can manage all profiles
CREATE POLICY "Service role can manage profiles" ON user_profiles
    FOR ALL USING (auth.role() = 'service_role');

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO user_profiles (
        id,
        first_name,
        last_name,
        role,
        preferences
    )
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'first_name', 'Usuario'),
        COALESCE(NEW.raw_user_meta_data->>'last_name', 'Nuevo'),
        'customer',
        '{
            "newsletter": true,
            "promotions": true,
            "language": "es"
        }'::jsonb
    );
    RETURN NEW;
END;
$$;

-- Trigger to automatically create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Trigger to update updated_at on profile changes
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RPC Functions for authentication

-- Get current user's role
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_role_result text;
BEGIN
    -- Return anonymous if no user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN 'anonymous';
    END IF;

    -- Get user role from profile
    SELECT role::text INTO user_role_result
    FROM user_profiles
    WHERE id = auth.uid();

    -- Return customer as default if no profile found
    RETURN COALESCE(user_role_result, 'customer');
END;
$$;

-- Check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Return false if no user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN false;
    END IF;

    -- Check if user has admin role
    RETURN EXISTS (
        SELECT 1 FROM user_profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$;

-- Check if current user is admin or logistics
CREATE OR REPLACE FUNCTION is_admin_or_logistics()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Return false if no user is authenticated
    IF auth.uid() IS NULL THEN
        RETURN false;
    END IF;

    -- Check if user has admin or logistics role
    RETURN EXISTS (
        SELECT 1 FROM user_profiles
        WHERE id = auth.uid() AND role IN ('admin', 'logistics')
    );
END;
$$;

-- Function to get user profile with role
CREATE OR REPLACE FUNCTION get_user_profile(user_id uuid DEFAULT auth.uid())
RETURNS TABLE (
    id uuid,
    first_name text,
    last_name text,
    phone text,
    birth_date date,
    gender text,
    avatar_url text,
    role text,
    preferences jsonb,
    created_at timestamptz,
    updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Return empty if no user provided or no permission
    IF user_id IS NULL THEN
        RETURN;
    END IF;

    -- Check if user can access this profile (self or admin)
    IF user_id = auth.uid() OR is_admin() THEN
        RETURN QUERY
        SELECT 
            up.id,
            up.first_name,
            up.last_name,
            up.phone,
            up.birth_date,
            up.gender,
            up.avatar_url,
            up.role::text,
            up.preferences,
            up.created_at,
            up.updated_at
        FROM user_profiles up
        WHERE up.id = user_id;
    END IF;
END;
$$;

-- Function to update user role (admin only)
CREATE OR REPLACE FUNCTION update_user_role(target_user_id uuid, new_role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Only admins can update roles
    IF NOT is_admin() THEN
        RAISE EXCEPTION 'Insufficient permissions to update user role';
    END IF;

    -- Validate role
    IF new_role NOT IN ('admin', 'logistics', 'customer', 'guest') THEN
        RAISE EXCEPTION 'Invalid role: %', new_role;
    END IF;

    -- Update the role
    UPDATE user_profiles
    SET role = new_role::user_role, updated_at = now()
    WHERE id = target_user_id;

    RETURN FOUND;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_current_user_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION is_admin_or_logistics() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_user_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_role(uuid, text) TO authenticated;

-- Create initial admin user
-- This will be done via Supabase dashboard or CLI after migration
-- For development, we'll create a function to set up admin

CREATE OR REPLACE FUNCTION setup_admin_user(
    admin_email text,
    admin_password text DEFAULT 'admin123',
    admin_first_name text DEFAULT 'Admin',
    admin_last_name text DEFAULT 'CompuÓptica'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    admin_user_id uuid;
    result jsonb;
BEGIN
    -- This function should only be called by service role or in development
    IF current_setting('app.environment', true) != 'development' AND auth.role() != 'service_role' THEN
        RETURN jsonb_build_object('error', 'This function can only be used in development');
    END IF;

    -- Check if admin already exists
    SELECT id INTO admin_user_id
    FROM auth.users
    WHERE email = admin_email;

    IF admin_user_id IS NOT NULL THEN
        -- Update existing user to admin
        UPDATE user_profiles
        SET role = 'admin', 
            first_name = admin_first_name,
            last_name = admin_last_name,
            updated_at = now()
        WHERE id = admin_user_id;

        RETURN jsonb_build_object(
            'success', true,
            'message', 'Existing user promoted to admin',
            'user_id', admin_user_id
        );
    END IF;

    -- Note: In production, admin users should be created through Supabase Auth
    -- This is just for development setup
    RETURN jsonb_build_object(
        'success', false,
        'message', 'Admin user must be created through Supabase Auth first',
        'instructions', 'Create user with email ' || admin_email || ' in Supabase Auth, then call this function'
    );
END;
$$;

-- Add helpful comments
COMMENT ON TABLE user_profiles IS 'Extended user profiles with roles and preferences';
COMMENT ON TYPE user_role IS 'User roles: admin (full access), logistics (order management), customer (normal user), guest (limited access)';
COMMENT ON FUNCTION get_current_user_role IS 'Returns the current authenticated user role';
COMMENT ON FUNCTION is_admin IS 'Checks if current user has admin role';
COMMENT ON FUNCTION is_admin_or_logistics IS 'Checks if current user has admin or logistics role';
COMMENT ON FUNCTION handle_new_user IS 'Automatically creates user profile when new user signs up';

-- Create a view for admin dashboard user management
CREATE OR REPLACE VIEW admin_user_overview AS
SELECT 
    up.id,
    au.email,
    up.first_name,
    up.last_name,
    up.role,
    up.created_at,
    up.updated_at,
    au.last_sign_in_at,
    au.email_confirmed_at IS NOT NULL as email_confirmed
FROM user_profiles up
JOIN auth.users au ON up.id = au.id
ORDER BY up.created_at DESC;

-- Grant access to admin view
GRANT SELECT ON admin_user_overview TO authenticated;

-- Create RLS policy for admin view
ALTER VIEW admin_user_overview SET (security_invoker = true);

-- Create function to get user stats for dashboard
CREATE OR REPLACE FUNCTION get_user_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_users integer;
    total_admins integer;
    total_customers integer;
    new_users_this_month integer;
    active_users_this_week integer;
BEGIN
    -- Only admins can access user stats
    IF NOT is_admin() THEN
        RETURN jsonb_build_object('error', 'Insufficient permissions');
    END IF;

    -- Get user counts
    SELECT COUNT(*) INTO total_users FROM user_profiles;
    SELECT COUNT(*) INTO total_admins FROM user_profiles WHERE role = 'admin';
    SELECT COUNT(*) INTO total_customers FROM user_profiles WHERE role = 'customer';
    
    SELECT COUNT(*) INTO new_users_this_month 
    FROM user_profiles 
    WHERE created_at >= date_trunc('month', now());
    
    SELECT COUNT(*) INTO active_users_this_week
    FROM user_profiles up
    JOIN auth.users au ON up.id = au.id
    WHERE au.last_sign_in_at >= now() - interval '7 days';

    RETURN jsonb_build_object(
        'total_users', total_users,
        'total_admins', total_admins,
        'total_customers', total_customers,
        'new_users_this_month', new_users_this_month,
        'active_users_this_week', active_users_this_week
    );
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_stats() TO authenticated;

-- Final setup message
SELECT 'User management schema created successfully!' as status;
SELECT 'Next steps: 1) Create admin user in Supabase Auth 2) Run setup_admin_user() 3) Test authentication flow' as instructions;