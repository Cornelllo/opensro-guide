export type ThemeName = 'light' | 'dark';

/** The colours of the diagrams. Keep them the same as in src/styles/base.css. */
export const PALETTES: Record<ThemeName, { background: string; surface: string; ink: string; muted: string }> = {
	light: { background: '#f7dfae', surface: '#fff7e3', ink: '#3a1f12', muted: '#6b4729' },
	dark: { background: '#0b2529', surface: '#153b40', ink: '#fbecca', muted: '#c5b78f' },
};
