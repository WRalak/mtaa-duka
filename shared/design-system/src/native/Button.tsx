import { Pressable, Text as RNText } from 'react-native';
import { useAppVariant } from './AppVariant';

/** Variants from `.btn` in docs/design/mtaani.css: primary, sec, gh, am, dk, dg; sizes default (52), sm (40), xl (64). */
export type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'amber' | 'dark' | 'danger';

const box: Record<ButtonKind, string> = {
  primary: 'bg-green-700',
  secondary: 'bg-white border-[1.5px] border-green-700',
  ghost: 'bg-transparent',
  amber: 'bg-amber',
  dark: 'bg-ink',
  danger: 'bg-err',
};
const label: Record<ButtonKind, string> = {
  primary: 'text-white',
  secondary: 'text-green-700',
  ghost: 'text-green-700',
  amber: 'text-ink',
  dark: 'text-white',
  danger: 'text-white',
};

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  /** `xl` is the rider app default (64 px). */
  size?: 'default' | 'small' | 'xl';
  disabled?: boolean;
  /** Shown while work is in progress (e.g. "Waiting for shops…"). Skeletons, not spinners. */
  busy?: boolean;
  busyLabel?: string;
  accessibilityHint?: string;
}

export function Button({ label: text, onPress, kind = 'primary', size, disabled, busy, busyLabel, accessibilityHint }: ButtonProps) {
  const app = useAppVariant();
  const s = size ?? (app === 'rider' ? 'xl' : 'default');
  const inactive = disabled || busy;
  const sizing = s === 'small' ? 'h-10 rounded-[10px] px-[14px] self-start' : s === 'xl' ? 'h-16 rounded-[18px] px-[18px] w-full' : 'h-[52px] rounded-[14px] px-[18px] w-full';
  const textSize = s === 'small' ? 'text-[14px]' : s === 'xl' ? 'text-[18px]' : 'text-[16px]';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={onPress}
      hitSlop={s === 'small' ? 2 : 0}
      className={`flex-row items-center justify-center ${sizing} ${inactive ? 'bg-[#D9D6CD]' : box[kind]} active:opacity-85`}
    >
      <RNText className={`${textSize} font-bold ${inactive ? 'text-ink-3' : label[kind]}`}>{busy && busyLabel ? busyLabel : text}</RNText>
    </Pressable>
  );
}
