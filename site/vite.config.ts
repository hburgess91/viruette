import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: { runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true) },
			// Every page is written out as a file. There is no server and nothing to query at run time.
			adapter: adapter({ pages: 'build', assets: 'build', strict: true }),
			prerender: { handleHttpError: 'fail', handleMissingId: 'warn' }
		})
	]
});
