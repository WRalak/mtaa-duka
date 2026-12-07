import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

/** `.btn` from docs/design/mtaani.css: primary, sec, gh, danger; `sm` = 40 px admin size. */
export function Button({ kind = 'primary', size = 'md', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' }) {
  const k = {
    primary: 'bg-green-700 text-white hover:bg-green-800',
    secondary: 'bg-white text-green-700 border-[1.5px] border-green-700',
    ghost: 'bg-transparent text-green-700',
    danger: 'bg-transparent text-err',
  }[kind];
  const s = size === 'sm' ? 'h-10 rounded-[10px] px-[14px] text-sm' : 'h-12 w-full rounded-[14px] px-[18px] text-base';
  return <button {...rest} className={`inline-flex items-center justify-center gap-2 font-bold disabled:bg-[#D9D6CD] disabled:text-ink-3 disabled:border-0 ${k} ${s} ${className}`} />;
}

export function Field({ label, htmlFor, hint, error, children, aside }: { label: string; htmlFor?: string; hint?: ReactNode; error?: string | null; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink-2">{label}</label>
        {aside}
      </div>
      {children}
      {error ? <span className="text-xs font-semibold text-err">{error}</span> : hint ? <span className="text-xs text-ink-3">{hint}</span> : null}
    </div>
  );
}

/** `.in` input (48 px on admin forms). */
export function TextInput({ invalid, className = '', ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      {...rest}
      className={`h-12 w-full rounded-[14px] border-[1.5px] bg-white px-4 text-base text-ink outline-none focus:border-green-700 focus:ring-[3px] focus:ring-green-100 ${invalid ? 'border-err' : 'border-line'} ${className}`}
    />
  );
}

/** `.toast` inline message. */
export function Notice({ tone, title, children }: { tone: 'ok' | 'warn' | 'err' | 'info'; title?: string; children: ReactNode }) {
  const t = { ok: ['bg-ok-bg text-ok', '✓'], warn: ['bg-warn-bg text-warn', '!'], err: ['bg-err-bg text-err', '×'], info: ['bg-info-bg text-info', 'i'] }[tone];
  return (
    <div role={tone === 'err' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-[13px] leading-[18px] ${t[0]}`}>
      <b>{t[1]}</b>
      <span>{title ? <b>{title} </b> : null}{children}</span>
    </div>
  );
}

/** 6-digit authenticator code: one input styled as the `.otp` boxes. */
export function CodeInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <div className="flex gap-2.5" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`flex h-[52px] w-12 items-center justify-center rounded-xl border-[1.5px] bg-white text-[22px] font-extrabold ${i === value.length ? 'border-green-700 ring-[3px] ring-green-100' : 'border-line'}`}>{value[i] ?? ''}</span>
        ))}
      </div>
      <input
        aria-label="Authenticator code"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
    </div>
  );
}
