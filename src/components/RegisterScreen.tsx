import { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, ArrowLeft, Loader2, Mail, User, Shield, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/obras';
import { z } from 'zod';

const registerSchema = z.object({
  email: z.string().email('Ingresa un correo electrónico válido'),
  fullName: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  role: z.enum(['presidente', 'codesol', 'tesoreria'], {
    errorMap: () => ({ message: 'Selecciona un rol válido' })
  }),
});

interface RegisterScreenProps {
  onBack: () => void;
}

const roles: { value: UserRole; label: string; description: string }[] = [
  { value: 'presidente', label: 'Presidente Municipal', description: 'Visualización y reportes ejecutivos' },
  { value: 'codesol', label: 'CODESOL/SIMILAR', description: 'Consulta de obras y reportes' },
  { value: 'tesoreria', label: 'Tesorería', description: 'Vista financiera y reportes' },
];

export function RegisterScreen({ onBack }: RegisterScreenProps) {
  const { requestAccess } = useAuth();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate input
    const result = registerSchema.safeParse({ 
      email, 
      fullName, 
      role: selectedRole 
    });
    
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    setIsLoading(true);
    try {
      const { error: reqError } = await requestAccess(
        email, 
        fullName, 
        selectedRole as UserRole
      );
      
      if (reqError) {
        setError(reqError.message);
      } else {
        setSuccess(true);
      }
    } catch (err) {
      setError('Error al enviar solicitud. Intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          className="w-full max-w-md"
        >
          <Card className="shadow-xl border-primary/20">
            <CardContent className="p-8 text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-xl font-bold">¡Solicitud Enviada!</h2>
              <p className="text-muted-foreground">
                Tu solicitud de acceso ha sido enviada al administrador. 
                Recibirás un correo electrónico cuando tu acceso sea aprobado.
              </p>
              <Button onClick={onBack} variant="outline" className="w-full gap-2">
                <ArrowLeft className="w-4 h-4" />
                Volver al Inicio
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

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
            <CardTitle className="text-2xl">Solicitar Acceso</CardTitle>
            <CardDescription className="text-primary-foreground/80">
              Completa el formulario para solicitar acceso al sistema
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-6 space-y-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="flex items-center gap-2">
                  <User className="w-4 h-4" /> Nombre completo
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Juan Pérez García"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Correo electrónico
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Rol solicitado
                </Label>
                <Select 
                  value={selectedRole} 
                  onValueChange={(v) => setSelectedRole(v as UserRole)}
                  disabled={isLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un rol..." />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map(r => (
                      <SelectItem key={r.value} value={r.value}>
                        <div>
                          <span className="font-medium">{r.label}</span>
                          <span className="text-muted-foreground text-xs ml-2">- {r.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  El rol de Administrador solo puede ser asignado por otro administrador.
                </p>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full gap-2" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enviando solicitud...
                  </>
                ) : (
                  'Enviar Solicitud'
                )}
              </Button>
            </form>

            <Button 
              variant="ghost" 
              className="w-full gap-2" 
              onClick={onBack}
              disabled={isLoading}
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al Inicio
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
