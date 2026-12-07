import { View, type ViewProps } from 'react-native';

/** `.sheet` bottom sheet with `.grab` handle (C05). Presentational; screens decide when it shows. */
export function Sheet({ children, className = '', ...rest }: ViewProps & { className?: string }) {
  return (
    <View {...rest} className={`absolute inset-x-0 bottom-0 gap-3 rounded-t-xl bg-white px-5 pb-5 pt-[10px] shadow-lg ${className}`}>
      <View className="h-1 w-10 self-center rounded-[2px] bg-[#D6D1C4]" />
      {children}
    </View>
  );
}
