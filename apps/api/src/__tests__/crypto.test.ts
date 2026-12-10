import { describe, expect, it } from 'vitest';
import {
  hashPassphrase,
  signSessionToken,
  verifyPassphrase,
  verifySessionToken,
} from '../lib/crypto';

describe('Web Crypto auth primitives', () => {
  it('hashes and verifies passphrases with PBKDF2-SHA256', async () => {
    const { hashHex, saltHex } = await hashPassphrase('my-2027-calm-life');
    expect(hashHex).toHaveLength(64);
    expect(saltHex).toHaveLength(32);

    expect(await verifyPassphrase('my-2027-calm-life', hashHex, saltHex)).toBe(true);
    expect(await verifyPassphrase('wrong-passphrase', hashHex, saltHex)).toBe(false);
  });

  it('signs and verifies HMAC-SHA256 session tokens and rejects tampering or expiry', async () => {
    const secret = 'unit-test-hmac-secret-at-least-32-chars';
    const token = await signSessionToken('user-123', secret, 3600);

    const payload = await verifySessionToken(token, secret);
    expect(payload?.sub).toBe('user-123');

    // Tampered token rejected
    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(await verifySessionToken(tampered, secret)).toBeNull();

    // Wrong secret rejected
    expect(await verifySessionToken(token, 'different-secret-value-123456789')).toBeNull();

    // Expired token rejected
    const expired = await signSessionToken('user-123', secret, -10);
    expect(await verifySessionToken(expired, secret)).toBeNull();
  });
});
