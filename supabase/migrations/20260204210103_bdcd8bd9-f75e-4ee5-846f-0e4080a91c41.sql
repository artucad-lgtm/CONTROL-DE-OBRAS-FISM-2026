-- Tabla para guardar los consecutivos usados (nunca se reutilizan)
CREATE TABLE public.consecutivos_procedimiento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anio INTEGER NOT NULL,
  consecutivo INTEGER NOT NULL,
  obra_id TEXT,
  modalidad TEXT NOT NULL,
  tipo_trabajo TEXT NOT NULL,
  numero_procedimiento TEXT NOT NULL,
  numero_contrato TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(anio, consecutivo)
);

-- Habilitar RLS
ALTER TABLE public.consecutivos_procedimiento ENABLE ROW LEVEL SECURITY;

-- Políticas RLS - todos los usuarios autenticados pueden ver y crear
CREATE POLICY "Authenticated users can view consecutivos"
ON public.consecutivos_procedimiento
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert consecutivos"
ON public.consecutivos_procedimiento
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update consecutivos"
ON public.consecutivos_procedimiento
FOR UPDATE
USING (auth.uid() IS NOT NULL);

-- Crear índice para búsqueda rápida por año
CREATE INDEX idx_consecutivos_anio ON public.consecutivos_procedimiento(anio);