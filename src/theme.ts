import { requireElement } from './dom';

// public/theme-init.js reads the same key before the page is first painted.
const THEME_KEY = 'opensro-guide-theme';

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function isDark(): boolean {
	const chosen = document.documentElement.dataset.theme;
	return chosen ? chosen === 'dark' : systemDark.matches;
}

/** Sets up the theme button. Until it is used, the page follows the system setting. */
export function startTheme(): void {
	const button = requireElement('theme-toggle');
	const update = (): void => {
		button.textContent = isDark() ? 'Light mode' : 'Dark mode';
	};
	button.addEventListener('click', () => {
		const next = isDark() ? 'light' : 'dark';
		document.documentElement.dataset.theme = next;
		try {
			localStorage.setItem(THEME_KEY, next);
		} catch {
			// Storage is blocked: the choice lasts until the page closes.
		}
		update();
	});
	systemDark.addEventListener('change', update);
	update();
}
