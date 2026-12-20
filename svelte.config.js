import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		adapter: adapter(),
		// The origin check runs in hooks.server.ts instead, so the Mollie webhook
		// (a form POST without an Origin header) can be let through on its own.
		csrf: { trustedOrigins: ['*'] }
	}
};

export default config;
