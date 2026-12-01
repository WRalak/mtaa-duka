/** Mtaani mark from the brand board: duka awning over three posts; the amber dot is the customer. */
export function Logo({ size = 32, label = false }: { size?: number; label?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={label ? 'img' : undefined}
      aria-label={label ? 'Mtaani' : undefined}
      aria-hidden={label ? undefined : true}
    >
      <rect width="48" height="48" rx="14" fill="#0A6B4B" />
      <path d="M11 18l3-7h20l3 7" fill="none" stroke="#fff" strokeWidth="3" />
      <path
        d="M11 18a3.25 3.25 0 0 0 6.5 0a3.25 3.25 0 0 0 6.5 0a3.25 3.25 0 0 0 6.5 0a3.25 3.25 0 0 0 6.5 0"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
      />
      <path d="M14 25v12M24 25v12M34 25v12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="25" r="3.2" fill="#F5B700" />
    </svg>
  );
}
