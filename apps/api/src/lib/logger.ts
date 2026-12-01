import pino from 'pino';

/**
 * PII masking for logs: Kenyan phone numbers become "+254 7•• ••• 678".
 * Applied to every log line via a formatter, so a phone number that slips into any field is still masked.
 */
const phoneRe = /(?<![\w-])(?:\+?254|0)?([17])(\d{2})[\s-]?(\d{3})[\s-]?(\d{3})\b/g;

export function maskPhones(text: string): string {
  return text.replace(phoneRe, (_m, a: string, _b: string, _c: string, d: string) => `+254 ${a}•• ••• ${d}`);
}

export function maskDeep(value: unknown): unknown {
  if (typeof value === 'string') return maskPhones(value);
  if (Array.isArray(value)) return value.map(maskDeep);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, maskDeep(v)]),
    );
  }
  return value;
}

export function createLogger(level: string, destination?: pino.DestinationStream) {
  return pino(
    {
      level,
      base: { service: 'mtaani-api' },
      redact: {
        paths: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.pin', '*.token'],
        censor: '[redacted]',
      },
      formatters: { log: (obj) => maskDeep(obj) as Record<string, unknown> },
      hooks: {
        logMethod(args, method) {
          method.apply(
            this,
            args.map((a) => (typeof a === 'string' ? maskPhones(a) : a)) as Parameters<typeof method>,
          );
        },
      },
    },
    destination,
  );
}

export type Logger = ReturnType<typeof createLogger>;
