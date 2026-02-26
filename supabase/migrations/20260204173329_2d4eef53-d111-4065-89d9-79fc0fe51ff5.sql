-- Crear el primer usuario administrador
-- Email: admin@fism.gob.mx / Password: Admin2025!

DO $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Verificar si ya existe un admin
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'administrador') THEN
    -- Crear usuario en auth.users usando la función de Supabase
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      aud,
      role
    ) VALUES (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      'admin@fism.gob.mx',
      crypt('Admin2025!', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Administrador FISM"}',
      'authenticated',
      'authenticated'
    )
    RETURNING id INTO admin_user_id;

    -- Asignar rol de administrador
    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_user_id, 'administrador');

    -- Crear perfil
    INSERT INTO public.profiles (user_id, email, full_name)
    VALUES (admin_user_id, 'admin@fism.gob.mx', 'Administrador FISM');
    
    RAISE NOTICE 'Admin user created: admin@fism.gob.mx';
  ELSE
    RAISE NOTICE 'Admin user already exists, skipping seed';
  END IF;
END $$;