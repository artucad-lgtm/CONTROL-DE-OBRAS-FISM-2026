import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const adminEmail = Deno.env.get("ADMIN_EMAIL");
const supabaseUrl = Deno.env.get("SUPABASE_URL");

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const roleLabels: Record<string, string> = {
  administrador: 'Administrador',
  presidente: 'Presidente Municipal',
  codesol: 'CODESOL/SIMILAR',
  tesoreria: 'Tesorería',
};

interface AccessRequestBody {
  email: string;
  fullName: string;
  requestedRole: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { email, fullName, requestedRole }: AccessRequestBody = await req.json();

    // Validate required fields
    if (!email || !fullName || !requestedRole) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    if (!adminEmail) {
      console.error('ADMIN_EMAIL not configured');
      return new Response(
        JSON.stringify({ error: 'Admin email not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    const roleLabel = roleLabels[requestedRole] || requestedRole;

    console.log(`Sending access request notification for ${email} to ${adminEmail}`);

    const emailResponse = await resend.emails.send({
      from: 'Sistema de Obras <onboarding@resend.dev>',
      to: [adminEmail],
      subject: `Nueva Solicitud de Acceso - ${fullName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #333; border-bottom: 2px solid #0066cc; padding-bottom: 10px;">
            Nueva Solicitud de Acceso
          </h1>
          
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h2 style="color: #333; margin-top: 0;">Detalles de la Solicitud</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">Nombre:</td>
                <td style="padding: 8px 0;">${fullName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">Correo:</td>
                <td style="padding: 8px 0;">${email}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">Rol Solicitado:</td>
                <td style="padding: 8px 0;">${roleLabel}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">Fecha:</td>
                <td style="padding: 8px 0;">${new Date().toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })}</td>
              </tr>
            </table>
          </div>
          
          <p style="color: #666; line-height: 1.6;">
            Por favor, accede al Sistema de Control de Obras para aprobar o rechazar esta solicitud.
          </p>
          
          <div style="margin-top: 20px; padding: 15px; background-color: #fff3cd; border-radius: 8px;">
            <p style="margin: 0; color: #856404;">
              <strong>⚠️ Nota:</strong> No respondas a este correo. Gestiona las solicitudes desde el panel de administración.
            </p>
          </div>
          
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
          <p style="color: #999; font-size: 12px;">
            Sistema de Control de Obras Públicas - H. Ayuntamiento de Mexquitic de Carmona
          </p>
        </div>
      `,
    });

    console.log("Access request notification sent:", emailResponse);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in send-access-request function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
};

serve(handler);
