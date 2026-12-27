/** Looks up an element the page cannot work without, failing loudly if the markup changed. */
export function requireElement<T extends HTMLElement = HTMLElement>(id: string): T {
	const element = document.getElementById(id);
	if (!element) {
		throw new Error(`Missing element #${id}`);
	}
	return element as T;
}
