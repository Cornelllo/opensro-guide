/** Reads from GitHub's API. A token is optional, but without one GitHub allows few requests. */
export async function githubJson<T>(path: string): Promise<T> {
	const token = process.env.GITHUB_TOKEN;
	const response = await fetch(`https://api.github.com/${path}`, {
		headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
	});
	if (!response.ok) throw new Error(`GitHub answered HTTP ${response.status} for ${path}`);
	return (await response.json()) as T;
}
