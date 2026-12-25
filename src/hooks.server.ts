import type { Handle, RequestEvent } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { parseBasicAuth, createLoginLimiter, clientKey } from '$lib/server/login';

// Generous enough for a few coaches mistyping behind the same club Wi-Fi
const limiter = createLoginLimiter({ maxFailures: 20, windowMs: 15 * 60 * 1000 });

function getClient(event: RequestEvent): string {
	try {
		return clientKey(event.getClientAddress());
	} catch {
		// ADDRESS_HEADER is set but the request did not come through a proxy
		return 'unknown';
	}
}

export const handle: Handle = async ({ event, resolve }) => {
	const credentials = parseBasicAuth(event.request.headers.get('authorization'));

	if (credentials) {
		const client = getClient(event);

		// Checked before the password, so a blocked client cannot learn that a guess was right
		const retryAfter = limiter.retryAfter(client);
		if (retryAfter > 0) {
			return new Response('Too many failed logins, try again later', {
				status: 429,
				headers: { 'Retry-After': String(retryAfter) }
			});
		}

		if (credentials.user === env.LOGIN_USER && credentials.password === env.LOGIN_PASSWORD) {
			return resolve(event);
		}
		limiter.recordFailure(client);
		console.warn(`[login] failed attempt from ${client}`);
	}

	return new Response('Unauthorized', {
		status: 401,
		headers: { 'WWW-Authenticate': 'Basic realm="D-Mon Hockey"' }
	});
};
