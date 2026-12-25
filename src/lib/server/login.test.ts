import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBasicAuth, createLoginLimiter, clientKey } from './login.ts';

const basic = (text: string) => `Basic ${btoa(text)}`;

test('basic auth: splits user and password on the first colon', () => {
	assert.deepEqual(parseBasicAuth(basic('coach:a:b')), { user: 'coach', password: 'a:b' });
});

test('basic auth: malformed base64 is rejected instead of throwing', () => {
	assert.equal(parseBasicAuth('Basic %%%'), null);
});

test('basic auth: missing header, other scheme and missing colon are rejected', () => {
	assert.equal(parseBasicAuth(null), null);
	assert.equal(parseBasicAuth('Bearer abc'), null);
	assert.equal(parseBasicAuth(basic('nocolon')), null);
});

const limits = { maxFailures: 3, windowMs: 60_000 };

test('limiter: blocks an address once it reaches the maximum failures', () => {
	const limiter = createLoginLimiter(limits);
	limiter.recordFailure('1.2.3.4', 0);
	limiter.recordFailure('1.2.3.4', 0);
	assert.equal(limiter.retryAfter('1.2.3.4', 0), 0);
	limiter.recordFailure('1.2.3.4', 0);
	assert.equal(limiter.retryAfter('1.2.3.4', 15_000), 45);
});

test('limiter: another address is unaffected', () => {
	const limiter = createLoginLimiter(limits);
	for (let i = 0; i < 3; i++) limiter.recordFailure('1.2.3.4', 0);
	assert.equal(limiter.retryAfter('5.6.7.8', 0), 0);
});

test('limiter: failures expire after the window', () => {
	const limiter = createLoginLimiter(limits);
	for (let i = 0; i < 3; i++) limiter.recordFailure('1.2.3.4', 0);
	assert.equal(limiter.retryAfter('1.2.3.4', 60_000), 0);
	limiter.recordFailure('1.2.3.4', 60_000);
	assert.equal(limiter.retryAfter('1.2.3.4', 60_000), 0);
});

test('client key: IPv6 addresses in one /64 share a key', () => {
	assert.equal(clientKey('2001:db8:1:2::5'), clientKey('2001:0db8:1:2:aaaa:bbbb:cccc:dddd'));
	assert.notEqual(clientKey('2001:db8:1:2::5'), clientKey('2001:db8:1:3::5'));
	assert.notEqual(clientKey('2001:db8::1'), clientKey('2001:db9::1'));
});

test('client key: IPv4 stays as is, also when mapped into IPv6', () => {
	assert.equal(clientKey('1.2.3.4'), '1.2.3.4');
	assert.equal(clientKey('::ffff:1.2.3.4'), '1.2.3.4');
});
