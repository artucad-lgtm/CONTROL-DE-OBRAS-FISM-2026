UPDATE auth.users 
SET email_change = COALESCE(email_change, '')
WHERE email = 'artucad@hotmail.com';