export type ThemeName = 'light' | 'dark';

/** The colours of the diagrams. Keep them the same as in src/styles/base.css. */
export const PALETTES: Record<ThemeName, { background: string; surface: string; ink: string; muted: string }> = {
	light: { background: '#e3ecf6', surface: '#fafcff', ink: '#14264d', muted: '#4d6186' },
	dark: { background: '#0d1732', surface: '#18264a', ink: '#e8effc', muted: '#9db0d3' },
};
