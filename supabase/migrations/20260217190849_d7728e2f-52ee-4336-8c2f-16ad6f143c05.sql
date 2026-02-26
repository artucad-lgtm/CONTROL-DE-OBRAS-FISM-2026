
-- Function to update updated_at column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Table: obras_data
CREATE TABLE public.obras_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  obra_id text NOT NULL,
  obra_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, obra_id)
);

ALTER TABLE public.obras_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own obras"
  ON public.obras_data FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own obras"
  ON public.obras_data FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own obras"
  ON public.obras_data FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own obras"
  ON public.obras_data FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE TRIGGER update_obras_data_updated_at
  BEFORE UPDATE ON public.obras_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Table: app_settings
CREATE TABLE public.app_settings (
  user_id uuid PRIMARY KEY,
  recursos_asignados numeric NOT NULL DEFAULT 0,
  contratado_municipal numeric NOT NULL DEFAULT 0,
  excel_loaded boolean NOT NULL DEFAULT false,
  supervisores jsonb NOT NULL DEFAULT '["ARQ. FLOR", "ARQ. ALAN", "ING. RONALDO"]'::jsonb,
  obras_conagua jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own settings"
  ON public.app_settings FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own settings"
  ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own settings"
  ON public.app_settings FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE TRIGGER update_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
