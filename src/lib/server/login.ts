// ─── Basic Auth header ────────────────────────────────────────────────────────

export interface Credentials {
	user: string;
	password: string;
}

/** Credentials from an Authorization header, or null when absent or malformed */
export function parseBasicAuth(header: string | null): Credentials | null {
	if (!header?.startsWith('Basic ')) return null;

	let decoded: string;
	try {
		decoded = atob(header.slice(6));
	} catch {
		return null;
	}

	const colon = decoded.indexOf(':');
	if (colon === -1) return null;
	return { user: decoded.slice(0, colon), password: decoded.slice(colon + 1) };
}

// ─── Failed-login limiter ─────────────────────────────────────────────────────
//
// Counts wrong passwords per client address in a fixed window. Kept in memory,
// so each Cloud Run instance counts for itself and a restart starts over.

const PRUNE_ABOVE = 1000;

export function createLoginLimiter({ maxFailures, windowMs }: { maxFailures: number; windowMs: number }) {
	const attempts = new Map<string, { failures: number; expiresAt: number }>();

	return {
		/** Seconds until this client may try again; 0 when it is not blocked */
		retryAfter(client: string, now = Date.now()): number {
			const entry = attempts.get(client);
			if (!entry || entry.expiresAt <= now || entry.failures < maxFailures) return 0;
			return Math.ceil((entry.expiresAt - now) / 1000);
		},

		recordFailure(client: string, now = Date.now()) {
			if (attempts.size > PRUNE_ABOVE) {
				for (const [key, { expiresAt }] of attempts) {
					if (expiresAt <= now) attempts.delete(key);
				}
			}
			const entry = attempts.get(client);
			if (entry && entry.expiresAt > now) entry.failures++;
			else attempts.set(client, { failures: 1, expiresAt: now + windowMs });
		}
	};
}

/**
 * The key to count an address under. One IPv6 connection owns a whole /64, so
 * those addresses share a key; otherwise switching address resets the count.
 */
export function clientKey(address: string): string {
	const ipv4 = address.match(/^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i);
	if (ipv4) return ipv4[1];
	if (!address.includes(':')) return address;

	const [head, tail] = address.split('::').map((part) => (part ? part.split(':') : []));
	const zeros = Array(Math.max(0, 8 - head.length - (tail?.length ?? 0))).fill('0');
	return [...head, ...zeros, ...(tail ?? [])]
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}
