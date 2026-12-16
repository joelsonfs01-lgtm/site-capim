import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { dispatchCheckoutAlerts } from './dispatch.ts';

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('REFERRAL_CRON_SECRET') || '';
  if (secret.length < 32 || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const url = Deno.env.get('EVOLUTION_API_URL');
  const key = Deno.env.get('EVOLUTION_API_KEY');
  if (!url || !key) return Response.json({ error: 'Provider unavailable' }, { status: 503 });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return Response.json(await dispatchCheckoutAlerts(admin, { url, key }));
  } catch { return Response.json({ error: 'Alert processing unavailable' }, { status: 503 }); }
});
