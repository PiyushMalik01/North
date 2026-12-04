import { describe, expect, it } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';
import { addProof, publicKeyMultibase, verifyProof } from './proof';
import { canonicalize } from './jcs';
import { base58Decode, base58Encode } from './base58';

describe('canonicalize', () => {
  it('sorts keys and drops whitespace', () => {
    expect(canonicalize({ b: 1, a: [true, null, 'x'], c: { z: 1, y: 2 } })).toBe(
      '{"a":[true,null,"x"],"b":1,"c":{"y":2,"z":1}}'
    );
  });
});

describe('base58', () => {
  it('round-trips, keeping leading zeros', () => {
    const bytes = Uint8Array.from([0, 0, 1, 2, 255, 128, 7]);
    expect(base58Decode(base58Encode(bytes))).toEqual(bytes);
    expect(base58Encode(Uint8Array.from([0, 0]))).toBe('11');
  });
});

describe('eddsa-jcs-2022 proof', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const doc = {
    '@context': ['https://www.w3.org/ns/credentials/v2'],
    type: ['VerifiableCredential'],
    name: 'x',
  };

  it('verifies what it signed', () => {
    const signed = addProof(doc, privateKey, 'https://example.test/issuer#k1');
    expect(verifyProof(signed, publicKey)).toBe(true);
  });

  it('fails when the document or proof options change', () => {
    const signed = addProof(doc, privateKey, 'https://example.test/issuer#k1');
    expect(verifyProof({ ...signed, name: 'y' }, publicKey)).toBe(false);
    expect(
      verifyProof(
        { ...signed, proof: { ...signed.proof, created: '2000-01-01T00:00:00Z' } },
        publicKey
      )
    ).toBe(false);
  });

  it('fails with another key', () => {
    const other = generateKeyPairSync('ed25519').publicKey;
    expect(verifyProof(addProof(doc, privateKey, 'k'), other)).toBe(false);
  });

  it('gives a z6Mk multikey for Ed25519', () => {
    expect(publicKeyMultibase(publicKey)).toMatch(/^z6Mk/);
  });
});
