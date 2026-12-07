import { AppError } from '../../common/errors';
import { createPolicyFetch } from '../http';

/** Outgoing SMS (critical notices, fallbacks). OTP codes are sent by Supabase Auth's send-SMS hook instead. */
export interface SmsSender {
  send(toE164: string, message: string): Promise<void>;
}

export interface AfricasTalkingConfig {
  username: string;
  apiKey: string;
  senderId?: string;
}

/** Africa's Talking messaging API (D-9). `username: "sandbox"` targets the sandbox. */
export class AfricasTalkingSms implements SmsSender {
  constructor(private readonly cfg: AfricasTalkingConfig, private readonly fetchImpl: typeof fetch = createPolicyFetch({ name: 'africastalking' })) {}

  async send(toE164: string, message: string): Promise<void> {
    const url = this.cfg.username === 'sandbox'
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';
    const body = new URLSearchParams({ username: this.cfg.username, to: toE164, message });
    if (this.cfg.senderId) body.set('from', this.cfg.senderId);
    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: { apiKey: this.cfg.apiKey, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const out = (await res.json().catch(() => ({}))) as { SMSMessageData?: { Recipients?: { status: string }[] } };
    const status = out.SMSMessageData?.Recipients?.[0]?.status;
    if (!res.ok || !status || !['Success', 'Sent'].includes(status)) {
      throw new AppError('SERVICE_UNAVAILABLE', 'The SMS could not be sent.', { provider: 'africastalking', status: status ?? res.status });
    }
  }
}

/** Used when no SMS credentials are configured: fails loudly rather than pretending to send. */
export class UnconfiguredSms implements SmsSender {
  async send(): Promise<void> {
    throw new AppError('SERVICE_UNAVAILABLE', 'SMS is not configured on this environment.');
  }
}
