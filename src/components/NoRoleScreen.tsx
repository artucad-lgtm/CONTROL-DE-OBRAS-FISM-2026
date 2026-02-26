import { motion } from 'framer-motion';
import { Building2, Clock, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

export function NoRoleScreen() {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="w-full max-w-md"
      >
        <Card className="shadow-xl border-primary/20">
          <CardHeader className="text-center bg-primary text-primary-foreground rounded-t-lg">
            <div className="flex justify-center mb-4">
              <Building2 className="w-16 h-16" />
            </div>
            <CardTitle className="text-2xl">Acceso Pendiente</CardTitle>
            <CardDescription className="text-primary-foreground/80">
              Sistema de Control de Obras Públicas
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-6 space-y-6 text-center">
            <div className="mx-auto w-16 h-16 bg-warning/20 rounded-full flex items-center justify-center">
              <Clock className="w-10 h-10 text-warning" />
            </div>
            
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Tu acceso está pendiente de aprobación</h3>
              <p className="text-muted-foreground text-sm">
                El administrador del sistema revisará tu solicitud y te notificará por correo electrónico cuando tu acceso sea aprobado.
              </p>
              <p className="text-muted-foreground text-xs mt-4">
                Sesión activa: {user?.email}
              </p>
            </div>

            <Button 
              variant="outline" 
              className="w-full gap-2" 
              onClick={signOut}
            >
              <LogOut className="w-4 h-4" />
              Cerrar Sesión
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
