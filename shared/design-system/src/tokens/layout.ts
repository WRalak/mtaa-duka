/** 4-point spacing scale (Components board). */
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 16: 64 } as const;

/** Radii: 8 chips · 12 inputs/icons · 16 cards · 24 sheets. */
export const radii = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

/** Component dimensions from the Components board. */
export const sizes = {
  buttonPrimary: 52,
  buttonRider: 64,
  buttonSmall: 40,
  minTouch: 44,
  tabBar: 66,
  adminTableRow: 52,
  mobileDesignWidth: 360,
} as const;
