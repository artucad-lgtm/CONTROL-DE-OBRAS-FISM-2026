import { useState, useEffect, useCallback } from 'react';
import { Check, X, Loader2, RefreshCw, UserPlus, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import type { UserRole } from '@/types/obras';

interface AccessRequest {
  id: string;
  email: string;
  full_name: string;
  requested_role: UserRole;
  status: string;
  created_at: string;
}

const roleLabels: Record<UserRole, string> = {
  administrador: 'Administrador',
  presidente: 'Presidente Municipal',
  codesol: 'CODESOL/SIMILAR',
  tesoreria: 'Tesorería',
};

export function AdminAccessRequests() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('access_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching requests:', error);
        toast({ title: 'Error', description: 'No se pudieron cargar las solicitudes', variant: 'destructive' });
      } else {
        setRequests(data as AccessRequest[]);
      }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleApprove = async (request: AccessRequest) => {
    setProcessingId(request.id);
    try {
      const { error } = await supabase.functions.invoke('approve-access', {
        body: { requestId: request.id }
      });

      if (error) {
        toast({ 
          title: 'Error', 
          description: error.message || 'No se pudo aprobar la solicitud', 
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Aprobado', 
          description: `Se ha aprobado el acceso para ${request.full_name}` 
        });
        fetchRequests();
      }
    } catch (err) {
      toast({ title: 'Error', description: 'Error al procesar la solicitud', variant: 'destructive' });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (request: AccessRequest) => {
    setProcessingId(request.id);
    try {
      const { error } = await supabase.functions.invoke('reject-access', {
        body: { requestId: request.id }
      });

      if (error) {
        toast({ 
          title: 'Error', 
          description: error.message || 'No se pudo rechazar la solicitud', 
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Rechazado', 
          description: `Se ha rechazado la solicitud de ${request.full_name}` 
        });
        fetchRequests();
      }
    } catch (err) {
      toast({ title: 'Error', description: 'Error al procesar la solicitud', variant: 'destructive' });
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Solicitudes de Acceso
          </CardTitle>
          <CardDescription>
            Administra las solicitudes de acceso pendientes
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={fetchRequests} disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No hay solicitudes pendientes</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol Solicitado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium">{request.full_name}</TableCell>
                  <TableCell>{request.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {roleLabels[request.requested_role] || request.requested_role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDate(request.created_at)}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleApprove(request)}
                      disabled={processingId === request.id}
                    >
                      {processingId === request.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Check className="w-4 h-4 mr-1" />
                          Aprobar
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleReject(request)}
                      disabled={processingId === request.id}
                    >
                      {processingId === request.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <X className="w-4 h-4 mr-1" />
                          Rechazar
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
