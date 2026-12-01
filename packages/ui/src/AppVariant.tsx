import { createContext, useContext } from 'react';

/** Which app is rendering. The rider app uses larger type and 64 px primary buttons (brand board). */
export type AppVariant = 'customer' | 'shop' | 'rider';
const Ctx = createContext<AppVariant>('customer');
export const AppVariantProvider = Ctx.Provider;
export const useAppVariant = () => useContext(Ctx);
