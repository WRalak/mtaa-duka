/** Colours from docs/design/mtaani.css (Mtaani Design System v1). Do not add colours here without a design change. */
export const colors = {
  green900: '#06382A',
  green800: '#08503C',
  green700: '#0A6B4B',
  green600: '#0F7D59',
  green200: '#BFE0CF',
  green100: '#E2F1E9',
  green50: '#F1F8F4',
  amber: '#F5B700',
  amber700: '#8A5A00',
  amber100: '#FFF2C7',
  clay: '#B4532A',
  clay100: '#FBE9E0',
  ink: '#12201A',
  ink2: '#34433C',
  ink3: '#5B6A63',
  line: '#E3DFD4',
  line2: '#EFECE4',
  bg: '#F7F5EF',
  white: '#FFFFFF',
  ok: '#1E7A46',
  okBg: '#E4F3EA',
  warn: '#8A5A00',
  warnBg: '#FFF1C9',
  err: '#B42318',
  errBg: '#FDE8E6',
  info: '#1D5FA8',
  infoBg: '#E6EFFA',
  mpesa: '#00A651',
} as const;

/** Risk scale: each level has a shape + word; colour is never the only signal. Critical is the only solid fill. */
export const risk = {
  low: { fg: '#1E7A46', bg: '#E4F3EA', shape: '●', label: 'Low' },
  medium: { fg: '#7A5000', bg: '#FFEDB8', shape: '▲', label: 'Medium' },
  high: { fg: '#A63F0B', bg: '#FCE1CF', shape: '◆', label: 'High' },
  critical: { fg: '#FFFFFF', bg: '#B42318', shape: '■', label: 'Critical' },
} as const;

/** Per-app accent from the brand board. */
export const appAccent = {
  customer: colors.green700,
  shop: colors.amber,
  rider: colors.ink,
  ops: colors.green900,
} as const;

export type ColorToken = keyof typeof colors;
export type RiskLevelToken = keyof typeof risk;
