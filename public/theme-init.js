// Runs before the first paint, so a saved theme does not flash the other one. See src/theme.ts.
try {
	const theme = localStorage.getItem('opensro-guide-theme');
	if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch {
	// Storage is blocked: follow the system setting.
}
