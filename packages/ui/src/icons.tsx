import Svg, { Circle, Path } from 'react-native-svg';

/** Tab icons from the approved frames (C07, S04, R03). 2 px stroke, rounded, 24 grid. */
type Shape = { d: string } | { cx: number; cy: number; r: number };
const icons = {
  home: [{ d: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' }],
  receipt: [{ d: 'M6 2h12v20l-3-2-3 2-3-2-3 2z' }, { d: 'M9 7h6M9 11h6' }],
  chat: [{ d: 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z' }],
  person: [{ cx: 12, cy: 8, r: 4 }, { d: 'M4 21c0-4 4-6 8-6s8 2 8 6' }],
  bell: [{ d: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4z' }, { d: 'M10 21h4' }],
  bag: [{ d: 'M5 8h14l-1 13H6z' }, { d: 'M9 8V6a3 3 0 0 1 6 0v2' }],
  wallet: [{ d: 'M3 7h16a2 2 0 0 1 2 2v10H3z' }, { d: 'M3 7l12-4v4' }],
  shop: [{ d: 'M3 9l1.5-5h15L21 9' }, { d: 'M5 13v8h14v-8' }],
  bike: [{ cx: 6, cy: 17, r: 3.5 }, { cx: 18, cy: 17, r: 3.5 }, { d: 'M6 17l4-8h5l3 8' }],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof icons;

export function Icon({ name, color, size = 22 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(icons[name] as Shape[]).map((s, i) =>
        'd' in s ? <Path key={i} d={s.d} /> : <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} />,
      )}
    </Svg>
  );
}
