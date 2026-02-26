ALTER TABLE consecutivos_procedimiento 
ADD CONSTRAINT unique_anio_consecutivo UNIQUE (anio, consecutivo);