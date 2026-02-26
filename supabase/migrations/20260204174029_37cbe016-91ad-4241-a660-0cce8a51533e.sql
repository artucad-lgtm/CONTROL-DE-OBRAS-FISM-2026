DO $$
DECLARE
  old_admin_id uuid;
  new_admin_id uuid;
BEGIN
  -- Eliminar usuario admin anterior si existe
  SELECT id INTO old_admin_id FROM auth.users WHERE email = 'admin@fism.gob.mx';
  
  IF old_admin_id IS NOT NULL THEN
    DELETE FROM public.profiles WHERE user_id = old_admin_id;
    DELETE FROM public.user_roles WHERE user_id = old_admin_id;
    DELETE FROM auth.users WHERE id = old_admin_id;
  END IF;

  -- Verificar si ya existe el nuevo admin
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'artucad@hotmail.com') THEN
    -- Crear nuevo usuario administrador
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
      'artucad@hotmail.com',
      crypt('Texano22', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Administrador FISM"}',
      'authenticated',
      'authenticated'
    )
    RETURNING id INTO new_admin_id;

    -- Asignar rol de administrador
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new_admin_id, 'administrador');

    -- Crear perfil
    INSERT INTO public.profiles (user_id, email, full_name)
    VALUES (new_admin_id, 'artucad@hotmail.com', 'Administrador FISM');
  END IF;
END $$;