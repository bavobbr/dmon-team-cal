import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// SvelteKit provides $env at build time; plain Node needs a stand-in
const envModule = `data:text/javascript,${encodeURIComponent("export const env = { SITE_USER: 'x', SITE_PASSWORD: 'x' };")}`;
register(`data:text/javascript,${encodeURIComponent(`
	export const resolve = (specifier, context, next) =>
		specifier === '$env/dynamic/private'
			? { url: ${JSON.stringify(envModule)}, shortCircuit: true }
			: next(specifier, context);
`)}`);

// Twizzit stand-in: every login hands out a new session cookie
let logins = 0;
globalThis.fetch = (async (_url: string, init?: RequestInit) =>
	init?.method === 'POST'
		? new Response('', { headers: { 'set-cookie': `session=${++logins}` } })
		: new Response('<input name="token" value="t">')) as typeof fetch;

const { getSiteCookie, clearCookieCache } = await import('./auth.ts');

test('site cookie: clearing an expired cookie forces a new login', async () => {
	const expired = await getSiteCookie();
	assert.equal(await getSiteCookie(), expired);
	clearCookieCache(expired);
	assert.notEqual(await getSiteCookie(), expired);
});

test('site cookie: a late failure with the old cookie keeps the new session', async () => {
	const old = await getSiteCookie();
	clearCookieCache(old);
	const fresh = await getSiteCookie();
	clearCookieCache(old);
	assert.equal(await getSiteCookie(), fresh);
});
