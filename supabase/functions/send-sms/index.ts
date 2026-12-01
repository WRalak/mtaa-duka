// Supabase Auth "Send SMS" hook → Africa's Talking (decision D-9). Deno Edge Function.
// Env (set as function secrets, never in git):
//   SEND_SMS_HOOK_SECRET   "v1,whsec_..." from the Auth hook settings (verifies the call came from Supabase Auth)
//   AT_USERNAME            Africa's Talking username ("sandbox" for the sandbox)
//   AT_API_KEY             Africa's Talking API key
//   AT_SENDER_ID           approved alphanumeric sender ID, e.g. MTAANI (optional until approved)
import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

const AT_URL = (username: string) =>
  username === 'sandbox' ? 'https://api.sandbox.africastalking.com/version1/messaging' : 'https://api.africastalking.com/version1/messaging';

Deno.serve(async (req) => {
  const payload = await req.text();
  const secret = (Deno.env.get('SEND_SMS_HOOK_SECRET') ?? '').replace('v1,whsec_', '');
  let event: { user: { phone: string }; sms: { otp: string } };
  try {
    event = new Webhook(secret).verify(payload, Object.fromEntries(req.headers)) as typeof event;
  } catch {
    return new Response(JSON.stringify({ error: { http_code: 401, message: 'invalid signature' } }), { status: 401 });
  }
  const username = Deno.env.get('AT_USERNAME') ?? '';
  const apiKey = Deno.env.get('AT_API_KEY') ?? '';
  if (!username || !apiKey) {
    return new Response(JSON.stringify({ error: { http_code: 500, message: 'SMS provider not configured' } }), { status: 500 });
  }
  const to = event.user.phone.startsWith('+') ? event.user.phone : `+${event.user.phone}`;
  // Wording follows C04: the app tells users to look for the latest SMS from MTAANI.
  const message = `${event.sms.otp} is your Mtaani code. It expires in 10 minutes. Never share it — Mtaani will never ask for it.`;
  const body = new URLSearchParams({ username, to, message });
  const sender = Deno.env.get('AT_SENDER_ID');
  if (sender) body.set('from', sender);
  const res = await fetch(AT_URL(username), {
    method: 'POST',
    headers: { apiKey, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const out = await res.json().catch(() => ({}));
  const recipient = out?.SMSMessageData?.Recipients?.[0];
  if (!res.ok || !recipient || !['Success', 'Sent'].includes(recipient.status)) {
    // Never log the code or the full number.
    console.error('africastalking send failed', res.status, recipient?.status ?? 'no recipient');
    return new Response(JSON.stringify({ error: { http_code: 502, message: 'SMS could not be sent' } }), { status: 502 });
  }
  return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
});
