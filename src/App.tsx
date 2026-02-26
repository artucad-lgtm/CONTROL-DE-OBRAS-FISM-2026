import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppProvider } from "@/contexts/AppContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { MainLayout } from "@/components/MainLayout";
import { LoginScreen } from "@/components/LoginScreen";
import { NoRoleScreen } from "@/components/NoRoleScreen";
import { ResetPasswordScreen } from "@/components/ResetPasswordScreen";
import { Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

const queryClient = new QueryClient();

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 flex items-center justify-center">
      <Loader2 className="w-12 h-12 animate-spin text-primary" />
    </div>
  );
}

function AuthenticatedApp() {
  const { role, permisos } = useAuth();

  // User is authenticated but has no role assigned yet
  if (!role || !permisos) {
    return <NoRoleScreen />;
  }

  return <MainLayout />;
}

function AppContent() {
  const { user, isLoading } = useAuth();
  const [isRecovery, setIsRecovery] = useState(false);

  useEffect(() => {
    // Detect recovery token in URL hash
    const hash = window.location.hash;
    if (hash.includes('type=recovery')) {
      setIsRecovery(true);
    }
  }, []);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isRecovery) {
    return <ResetPasswordScreen onDone={() => setIsRecovery(false)} />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  return <AuthenticatedApp />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <AppProvider>
          <Toaster />
          <Sonner />
          <AppContent />
        </AppProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
