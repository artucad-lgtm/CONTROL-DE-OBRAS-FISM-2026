import { useMemo } from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle2, TrendingDown, Wallet, FileWarning } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useApp } from '@/contexts/AppContext';
import type { Alerta, SeveridadAlerta } from '@/types/obras';

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
};

const severidadConfig: Record<SeveridadAlerta, { color: string; bgColor: string; icon: React.ElementType }> = {
  critica: { color: 'text-red-600', bgColor: 'bg-red-50 border-red-200', icon: AlertCircle },
  advertencia: { color: 'text-yellow-600', bgColor: 'bg-yellow-50 border-yellow-200', icon: AlertTriangle },
  info: { color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-200', icon: Info },
};

export function AlertasFinancieras() {
  const { obras, recursosAsignados } = useApp();

  const alertas = useMemo((): Alerta[] => {
    const result: Alerta[] = [];
    
    // Ejercido = Σ(MODIFICADO MUNICIPAL + AMPLIADO MUNICIPAL)
    const ejercido = obras.reduce((sum, o) => sum + (o.modificadoMunicipal || 0) + (o.ampliadoMunicipal || 0), 0);
    const disponible = recursosAsignados - ejercido;
    const porcentajeEjercido = recursosAsignados > 0 ? (ejercido / recursosAsignados) * 100 : 0;

    // 🔴 CRÍTICA: Exceso de gasto - Ejercido excede Recursos Asignados
    if (ejercido > recursosAsignados && recursosAsignados > 0) {
      result.push({
        id: 'exceso_gasto_global',
        tipo: 'exceso_gasto',
        severidad: 'critica',
        titulo: 'Exceso de Gasto',
        mensaje: `El ejercido (contratado) excede los recursos asignados por ${formatCurrency(ejercido - recursosAsignados)}`,
        valorActual: ejercido,
        valorLimite: recursosAsignados,
      });
    }

    // 🟡 ADVERTENCIA: Recursos casi agotados (menos del 10% disponible)
    if (disponible > 0 && disponible < recursosAsignados * 0.1 && recursosAsignados > 0) {
      result.push({
        id: 'recursos_casi_agotados',
        tipo: 'recursos_agotados',
        severidad: 'advertencia',
        titulo: 'Recursos Casi Agotados',
        mensaje: `Solo queda ${formatCurrency(disponible)} disponible (${(100 - porcentajeEjercido).toFixed(1)}% del presupuesto)`,
        valorActual: disponible,
        valorLimite: recursosAsignados * 0.1,
      });
    }

    // 🔵 INFO: Alto consumo de recursos (más del 80%)
    if (porcentajeEjercido >= 80 && porcentajeEjercido < 100) {
      result.push({
        id: 'alto_consumo',
        tipo: 'alto_consumo',
        severidad: 'info',
        titulo: 'Alto Consumo de Recursos',
        mensaje: `Se ha ejercido el ${porcentajeEjercido.toFixed(1)}% del presupuesto asignado`,
        valorActual: ejercido,
        valorLimite: recursosAsignados,
      });
    }

    // Revisar cada obra
    obras.forEach(obra => {
      const tieneEstimaciones = obra.estimaciones.length > 0;
      const porcentajeAvance = obra.porcentajeFinanciero;

      // 🔴 CRÍTICA: Obra con estimaciones pero sin pagos (0%)
      if (tieneEstimaciones && porcentajeAvance === 0) {
        result.push({
          id: `sin_pagos_${obra.id}`,
          tipo: 'retraso_pagos',
          severidad: 'critica',
          titulo: 'Obra Sin Pagos',
          mensaje: `Esta obra tiene ${obra.estimaciones.length} estimación(es) registrada(s) pero 0% de avance financiero`,
          obraId: obra.id,
          obraNombre: obra.nombre,
          valorActual: 0,
          valorLimite: obra.montoContratado,
        });
      }

      // 🟡 ADVERTENCIA: Obra con retraso en pagos (<30% con estimaciones)
      if (tieneEstimaciones && porcentajeAvance > 0 && porcentajeAvance < 30) {
        result.push({
          id: `retraso_${obra.id}`,
          tipo: 'retraso_pagos',
          severidad: 'advertencia',
          titulo: 'Retraso en Pagos',
          mensaje: `Esta obra solo tiene ${porcentajeAvance.toFixed(1)}% de avance financiero`,
          obraId: obra.id,
          obraNombre: obra.nombre,
          valorActual: obra.totalPagado,
          valorLimite: obra.montoContratado,
        });
      }

      // 🟡 ADVERTENCIA: Obra contratada sin estimaciones
      if (!tieneEstimaciones && obra.montoContratado > 0) {
        result.push({
          id: `sin_estimaciones_${obra.id}`,
          tipo: 'sin_estimaciones',
          severidad: 'advertencia',
          titulo: 'Sin Estimaciones',
          mensaje: `Esta obra tiene un monto contratado de ${formatCurrency(obra.montoContratado)} pero no tiene estimaciones registradas`,
          obraId: obra.id,
          obraNombre: obra.nombre,
          valorActual: 0,
          valorLimite: obra.montoContratado,
        });
      }

      // 🔵 INFO: Obra completada (100%)
      if (porcentajeAvance >= 100) {
        result.push({
          id: `completada_${obra.id}`,
          tipo: 'obra_completada',
          severidad: 'info',
          titulo: 'Obra Completada',
          mensaje: `Esta obra ha alcanzado el 100% de avance financiero`,
          obraId: obra.id,
          obraNombre: obra.nombre,
          valorActual: obra.totalPagado,
          valorLimite: obra.montoContratado,
        });
      }
    });

    // Ordenar por severidad
    const orden: Record<SeveridadAlerta, number> = { critica: 0, advertencia: 1, info: 2 };
    return result.sort((a, b) => orden[a.severidad] - orden[b.severidad]);
  }, [obras, recursosAsignados]);

  const contadores = useMemo(() => ({
    criticas: alertas.filter(a => a.severidad === 'critica').length,
    advertencias: alertas.filter(a => a.severidad === 'advertencia').length,
    info: alertas.filter(a => a.severidad === 'info').length,
  }), [alertas]);

  // Ejercido = Σ(MODIFICADO MUNICIPAL + AMPLIADO MUNICIPAL)
  const ejercido = obras.reduce((sum, o) => sum + (o.modificadoMunicipal || 0) + (o.ampliadoMunicipal || 0), 0);
  const disponible = recursosAsignados - ejercido;
  const porcentajeEjercido = recursosAsignados > 0 ? (ejercido / recursosAsignados) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Resumen de estado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recursos Asignados</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(recursosAsignados)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">% Ejercido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{porcentajeEjercido.toFixed(1)}%</p>
            <Progress value={Math.min(porcentajeEjercido, 100)} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Disponible</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap ${disponible < 0 ? 'text-red-600' : ''}`}>
              {formatCurrency(disponible)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Obras</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{obras.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Contadores de alertas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className={`border-2 transition-all ${contadores.criticas > 0 ? 'border-red-500 bg-gradient-to-br from-red-50 to-red-100 shadow-sm shadow-red-200' : ''}`}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${contadores.criticas > 0 ? 'bg-red-200' : 'bg-muted'}`}>
                <AlertCircle className={`w-6 h-6 ${contadores.criticas > 0 ? 'text-red-600' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <p className={`text-3xl font-bold ${contadores.criticas > 0 ? 'text-red-700' : ''}`}>{contadores.criticas}</p>
                <p className="text-sm text-muted-foreground">Alertas Críticas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-2 transition-all ${contadores.advertencias > 0 ? 'border-yellow-500 bg-gradient-to-br from-yellow-50 to-yellow-100 shadow-sm shadow-yellow-200' : ''}`}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${contadores.advertencias > 0 ? 'bg-yellow-200' : 'bg-muted'}`}>
                <AlertTriangle className={`w-6 h-6 ${contadores.advertencias > 0 ? 'text-yellow-600' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <p className={`text-3xl font-bold ${contadores.advertencias > 0 ? 'text-yellow-700' : ''}`}>{contadores.advertencias}</p>
                <p className="text-sm text-muted-foreground">Advertencias</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-2 transition-all ${contadores.info > 0 ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-sm shadow-blue-200' : ''}`}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${contadores.info > 0 ? 'bg-blue-200' : 'bg-muted'}`}>
                <CheckCircle2 className={`w-6 h-6 ${contadores.info > 0 ? 'text-blue-600' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <p className={`text-3xl font-bold ${contadores.info > 0 ? 'text-blue-700' : ''}`}>{contadores.info}</p>
                <p className="text-sm text-muted-foreground">Informativas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de alertas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Alertas Activas ({alertas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {alertas.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-500" />
              <p>No hay alertas activas. Todo está en orden.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertas.map(alerta => {
                const config = severidadConfig[alerta.severidad];
                const IconComponent = config.icon;
                
                const shadowClass = alerta.severidad === 'critica' 
                  ? 'shadow-sm shadow-red-200' 
                  : alerta.severidad === 'advertencia' 
                    ? 'shadow-sm shadow-yellow-200' 
                    : 'shadow-sm shadow-blue-200';
                
                return (
                  <div
                    key={alerta.id}
                    className={`p-4 rounded-lg border-2 ${config.bgColor} ${shadowClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <IconComponent className={`w-5 h-5 mt-0.5 ${config.color}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold">{alerta.titulo}</h4>
                          <Badge variant={alerta.severidad === 'critica' ? 'destructive' : alerta.severidad === 'advertencia' ? 'secondary' : 'outline'}>
                            {alerta.severidad === 'critica' ? 'Crítica' : alerta.severidad === 'advertencia' ? 'Advertencia' : 'Info'}
                          </Badge>
                        </div>
                        {alerta.obraNombre && (
                          <p className="text-sm font-medium mt-1 truncate">
                            📍 {alerta.obraNombre}
                          </p>
                        )}
                        <p className="text-sm text-muted-foreground mt-1">{alerta.mensaje}</p>
                        {alerta.valorActual !== undefined && alerta.valorLimite !== undefined && (
                          <div className="mt-2">
                            <div className="flex justify-between text-xs text-muted-foreground mb-1">
                              <span>Actual: {formatCurrency(alerta.valorActual)}</span>
                              <span>Límite: {formatCurrency(alerta.valorLimite)}</span>
                            </div>
                            <Progress 
                              value={Math.min((alerta.valorActual / alerta.valorLimite) * 100, 100)} 
                              className="h-2"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}